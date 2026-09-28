import OpenAI from 'openai';
import { DEEPSEEK_MODELS as MODELS } from './models';
import { logAIInteraction, startTimer, extractTokenUsage, serializeMessages, AIInteractionType } from './logger';
export function createDeepSeekClient() {
    const apiKey = process.env.DEEPSEEK_API_KEY;
    if (!apiKey) {
        throw new Error('DEEPSEEK_API_KEY environment variable is not set');
    }
    return new OpenAI({
        apiKey,
        baseURL: 'https://api.deepseek.com/v1',
    });
}
export { DEEPSEEK_MODELS, modelFor } from './models';
export type { DeepSeekModel, ModelPurpose } from './models';
export interface AICallMetadata {
    interactionType?: AIInteractionType;
    context?: {
        user_id?: string;
        course_id?: string;
        session_id?: string;
        assignment_id?: string;
        [key: string]: any;
    };
}
export async function chatCompletion(messages: OpenAI.Chat.ChatCompletionMessageParam[], options?: {
    model?: string;
    temperature?: number;
    maxTokens?: number;
}, metadata?: AICallMetadata) {
    const client = createDeepSeekClient();
    const elapsed = startTimer();
    try {
        const response = await client.chat.completions.create({
            model: options?.model || MODELS.fast,
            messages,
            temperature: options?.temperature ?? 0.7,
            max_tokens: options?.maxTokens ?? 4096,
            stream: false,
        });
        const duration = elapsed();
        logAIInteraction({
            interaction_type: metadata?.interactionType || 'chat_sync',
            model: options?.model || MODELS.fast,
            messages: serializeMessages(messages as any[]),
            temperature: options?.temperature ?? 0.7,
            max_tokens: options?.maxTokens ?? 4096,
            response_content: response.choices[0]?.message?.content || '',
            response_metadata: extractTokenUsage(response),
            duration_ms: duration,
            context_metadata: metadata?.context,
        }).catch(() => { });
        return response;
    }
    catch (error: any) {
        const duration = elapsed();
        logAIInteraction({
            interaction_type: metadata?.interactionType || 'chat_sync',
            model: options?.model || MODELS.fast,
            messages: serializeMessages(messages as any[]),
            temperature: options?.temperature ?? 0.7,
            max_tokens: options?.maxTokens ?? 4096,
            duration_ms: duration,
            error: error?.message || String(error),
            context_metadata: metadata?.context,
        }).catch(() => { });
        throw error;
    }
}
export async function streamChatCompletion(messages: OpenAI.Chat.ChatCompletionMessageParam[], options?: {
    model?: string;
    temperature?: number;
    maxTokens?: number;
}, metadata?: AICallMetadata) {
    const client = createDeepSeekClient();
    const elapsed = startTimer();
    logAIInteraction({
        interaction_type: metadata?.interactionType || 'chat',
        model: options?.model || MODELS.fast,
        messages: serializeMessages(messages as any[]),
        temperature: options?.temperature ?? 0.7,
        max_tokens: options?.maxTokens ?? 4096,
        response_content: '[STREAMING — response logged separately on completion]',
        duration_ms: 0,
        context_metadata: metadata?.context,
    }).catch(() => { });
    try {
        const stream = await client.chat.completions.create({
            model: options?.model || MODELS.fast,
            messages,
            temperature: options?.temperature ?? 0.7,
            max_tokens: options?.maxTokens ?? 4096,
            stream: true,
        });
        return stream;
    }
    catch (error: any) {
        const duration = elapsed();
        logAIInteraction({
            interaction_type: metadata?.interactionType || 'chat',
            model: options?.model || MODELS.fast,
            messages: serializeMessages(messages as any[]),
            temperature: options?.temperature ?? 0.7,
            max_tokens: options?.maxTokens ?? 4096,
            duration_ms: duration,
            error: error?.message || String(error),
            context_metadata: metadata?.context,
        }).catch(() => { });
        throw error;
    }
}
export async function jsonCompletion<T>(messages: OpenAI.Chat.ChatCompletionMessageParam[], options?: {
    model?: string;
    temperature?: number;
}, metadata?: AICallMetadata): Promise<T> {
    const client = createDeepSeekClient();
    const elapsed = startTimer();
    try {
        const response = await client.chat.completions.create({
            model: options?.model || MODELS.fast,
            messages,
            temperature: options?.temperature ?? 0.3,
            response_format: { type: 'json_object' },
        });
        const duration = elapsed();
        const content = response.choices[0]?.message?.content;
        if (!content) {
            throw new Error('No content in response');
        }
        logAIInteraction({
            interaction_type: metadata?.interactionType || 'json_completion',
            model: options?.model || MODELS.fast,
            messages: serializeMessages(messages as any[]),
            temperature: options?.temperature ?? 0.3,
            response_content: content,
            response_metadata: extractTokenUsage(response),
            duration_ms: duration,
            context_metadata: metadata?.context,
        }).catch(() => { });
        try {
            return JSON.parse(content) as T;
        }
        catch (e) {
            throw new Error(`Failed to parse JSON response: ${content}`);
        }
    }
    catch (error: any) {
        const duration = elapsed();
        logAIInteraction({
            interaction_type: metadata?.interactionType || 'json_completion',
            model: options?.model || MODELS.fast,
            messages: serializeMessages(messages as any[]),
            temperature: options?.temperature ?? 0.3,
            duration_ms: duration,
            error: error?.message || String(error),
            context_metadata: metadata?.context,
        }).catch(() => { });
        throw error;
    }
}
export async function generateEmbedding(text: string): Promise<number[]> {
    throw new Error('Embedding generation not implemented. ' +
        'Consider using OpenAI embeddings or a local solution.');
}
