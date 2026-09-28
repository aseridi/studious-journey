import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
const DAILY_LIMITS: Record<string, number> = {
    chat: 200,
    parse: 50,
    analysis: 30,
    validation: 50,
    embedding: 500,
};
const DEFAULT_LIMIT = 100;
export interface RateLimitResult {
    allowed: boolean;
    used: number;
    limit: number;
    resetsIn: number;
}
function startOfUtcDay(): Date {
    const now = new Date();
    return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}
export async function checkRateLimit(supabase: SupabaseClient<Database>, userId: string, interactionType: string): Promise<RateLimitResult> {
    const limit = DAILY_LIMITS[interactionType] ?? DEFAULT_LIMIT;
    const windowStart = startOfUtcDay();
    const resetsIn = Math.ceil((windowStart.getTime() + 86400000 - Date.now()) / 1000);
    const { count, error } = await supabase
        .from('ai_interaction_logs')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('interaction_type', interactionType)
        .gte('created_at', windowStart.toISOString());
    if (error) {
        console.error('[rate-limit] count failed, allowing request:', error.message);
        return { allowed: true, used: 0, limit, resetsIn };
    }
    const used = count ?? 0;
    return { allowed: used < limit, used, limit, resetsIn };
}
export function rateLimitResponse(result: RateLimitResult): Response {
    return Response.json({
        error: 'Daily AI limit reached',
        used: result.used,
        limit: result.limit,
        resets_in_seconds: result.resetsIn,
    }, {
        status: 429,
        headers: {
            'Retry-After': String(result.resetsIn),
            'X-RateLimit-Limit': String(result.limit),
            'X-RateLimit-Remaining': String(Math.max(0, result.limit - result.used)),
        },
    });
}
