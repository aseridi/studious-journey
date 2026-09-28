import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import fs from 'fs';
import path from 'path';
export type AIInteractionType = 'chat' | 'chat_sync' | 'json_completion' | 'content_parse' | 'work_validation' | 'topic_extraction' | 'struggle_detection' | 'context_summary' | 'session_summary' | 'gemini_syllabus' | 'gemini_material' | 'embedding';
export interface AILogEntry {
    interaction_type: AIInteractionType;
    model: string;
    messages?: Array<{
        role: string;
        content: string;
    }>;
    prompt_text?: string;
    temperature?: number;
    max_tokens?: number;
    response_content?: string;
    response_metadata?: {
        finish_reason?: string;
        prompt_tokens?: number;
        completion_tokens?: number;
        total_tokens?: number;
        [key: string]: any;
    };
    duration_ms?: number;
    error?: string;
    context_metadata?: {
        user_id?: string;
        course_id?: string;
        session_id?: string;
        assignment_id?: string;
        material_id?: string;
        [key: string]: any;
    };
}
export interface AILogRecord extends AILogEntry {
    id: string;
    created_at: string;
}
const LOG_DIR = path.join(process.cwd(), '.ai-logs');
const LOG_FILE = path.join(LOG_DIR, 'interactions.jsonl');
function ensureLogDir() {
    try {
        if (!fs.existsSync(LOG_DIR)) {
            fs.mkdirSync(LOG_DIR, { recursive: true });
            const gitignorePath = path.join(process.cwd(), '.gitignore');
            if (fs.existsSync(gitignorePath)) {
                const gitignore = fs.readFileSync(gitignorePath, 'utf-8');
                if (!gitignore.includes('.ai-logs')) {
                    fs.appendFileSync(gitignorePath, '\n# AI interaction logs (auto-generated)\n.ai-logs/\n');
                }
            }
        }
    }
    catch {
    }
}
function writeLogToFile(record: AILogRecord): void {
    try {
        ensureLogDir();
        const line = JSON.stringify(record) + '\n';
        fs.appendFileSync(LOG_FILE, line, 'utf-8');
    }
    catch {
    }
}
export function readLogsFromFile(options?: {
    limit?: number;
    offset?: number;
    type?: string;
    errorsOnly?: boolean;
    search?: string;
}): {
    logs: AILogRecord[];
    total: number;
} {
    try {
        if (!fs.existsSync(LOG_FILE)) {
            return { logs: [], total: 0 };
        }
        const content = fs.readFileSync(LOG_FILE, 'utf-8');
        let records: AILogRecord[] = content
            .split('\n')
            .filter(line => line.trim())
            .map(line => {
            try {
                return JSON.parse(line);
            }
            catch {
                return null;
            }
        })
            .filter(Boolean) as AILogRecord[];
        records.reverse();
        if (options?.type) {
            records = records.filter(r => r.interaction_type === options.type);
        }
        if (options?.errorsOnly) {
            records = records.filter(r => r.error);
        }
        if (options?.search) {
            const term = options.search.toLowerCase();
            records = records.filter(r => (r.prompt_text?.toLowerCase().includes(term)) ||
                (r.response_content?.toLowerCase().includes(term)) ||
                (r.messages?.some(m => m.content.toLowerCase().includes(term))));
        }
        const total = records.length;
        const offset = options?.offset || 0;
        const limit = options?.limit || 50;
        return {
            logs: records.slice(offset, offset + limit),
            total
        };
    }
    catch {
        return { logs: [], total: 0 };
    }
}
let _logClient: ReturnType<typeof createClient<Database>> | null = null;
function getLogClient() {
    if (_logClient)
        return _logClient;
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !serviceKey) {
        return null;
    }
    _logClient = createClient<Database>(url, serviceKey);
    return _logClient;
}
export async function logAIInteraction(entry: AILogEntry): Promise<string | null> {
    const logId = crypto.randomUUID();
    const created_at = new Date().toISOString();
    const record: AILogRecord = {
        ...entry,
        id: logId,
        created_at,
    };
    try {
        writeLogToFile(record);
        const consoleEntry = {
            id: logId,
            timestamp: created_at,
            type: entry.interaction_type,
            model: entry.model,
            duration_ms: entry.duration_ms,
            tokens: entry.response_metadata?.total_tokens,
            prompt_tokens: entry.response_metadata?.prompt_tokens,
            completion_tokens: entry.response_metadata?.completion_tokens,
            error: entry.error || undefined,
            system_prompt_preview: entry.messages?.find(m => m.role === 'system')?.content?.slice(0, 200),
            user_message_preview: entry.messages?.filter(m => m.role === 'user').pop()?.content?.slice(0, 200),
            response_preview: entry.response_content?.slice(0, 200),
            context: entry.context_metadata,
        };
        if (entry.error) {
            console.error(`[AI Log] ${entry.interaction_type} FAILED:`, JSON.stringify(consoleEntry, null, 2));
        }
        else {
            console.log(`[AI Log] ${entry.interaction_type}:`, JSON.stringify(consoleEntry, null, 2));
        }
        const client = getLogClient();
        if (client) {
            const row: Database['public']['Tables']['ai_interaction_logs']['Insert'] = {
                id: logId,
                interaction_type: entry.interaction_type,
                model: entry.model,
                messages: (entry.messages as any) || null,
                prompt_text: entry.prompt_text || null,
                temperature: entry.temperature ?? null,
                max_tokens: entry.max_tokens ?? null,
                response_content: entry.response_content || null,
                response_metadata: (entry.response_metadata as any) || null,
                duration_ms: entry.duration_ms ?? null,
                error: entry.error || null,
                user_id: entry.context_metadata?.user_id ?? null,
                context_metadata: (entry.context_metadata as any) || null,
            };
            const { error: dbError } = await (client as any)
                .from('ai_interaction_logs')
                .insert(row);
            if (dbError) {
                console.warn(`[AI Logger] DB write failed (run migration 006 to enable):`, dbError.message);
            }
        }
        return logId;
    }
    catch (err) {
        console.warn('[AI Logger] Logging failed:', err);
        return null;
    }
}
export function startTimer(): () => number {
    const start = performance.now();
    return () => Math.round(performance.now() - start);
}
export function extractTokenUsage(response: any): AILogEntry['response_metadata'] {
    if (!response?.usage)
        return undefined;
    return {
        prompt_tokens: response.usage.prompt_tokens,
        completion_tokens: response.usage.completion_tokens,
        total_tokens: response.usage.total_tokens,
        finish_reason: response.choices?.[0]?.finish_reason,
    };
}
export function serializeMessages(messages: Array<{
    role: string;
    content: string | any;
}>): Array<{
    role: string;
    content: string;
}> {
    return messages.map(m => ({
        role: m.role,
        content: typeof m.content === 'string' ? m.content : JSON.stringify(m.content),
    }));
}
