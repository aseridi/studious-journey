import { NextRequest } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { readLogsFromFile } from '@/lib/ai/logger';
export async function GET(request: NextRequest) {
    try {
        const supabase = await createServerSupabaseClient();
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError || !user) {
            return new Response('Unauthorized', { status: 401 });
        }
        const { searchParams } = new URL(request.url);
        const type = searchParams.get('type');
        const model = searchParams.get('model');
        const limit = Math.min(parseInt(searchParams.get('limit') || '50'), 200);
        const offset = parseInt(searchParams.get('offset') || '0');
        const from = searchParams.get('from');
        const to = searchParams.get('to');
        const errorsOnly = searchParams.get('errors') === 'true';
        const search = searchParams.get('search');
        const source = searchParams.get('source') || 'auto';
        if (source === 'db' || source === 'auto') {
            try {
                let query = supabase
                    .from('ai_interaction_logs')
                    .select('*', { count: 'exact' })
                    .order('created_at', { ascending: false });
                if (type)
                    query = query.eq('interaction_type', type);
                if (model)
                    query = query.eq('model', model);
                if (from)
                    query = query.gte('created_at', from);
                if (to)
                    query = query.lte('created_at', to);
                if (errorsOnly)
                    query = query.not('error', 'is', null);
                if (search)
                    query = query.or(`prompt_text.ilike.%${search}%,response_content.ilike.%${search}%`);
                const { data, error, count } = await query.range(offset, offset + limit - 1);
                if (!error && data) {
                    return Response.json({
                        source: 'database',
                        logs: data,
                        total: count || 0,
                        limit,
                        offset,
                    });
                }
                if (source === 'db') {
                    return Response.json({
                        source: 'database',
                        error: error?.message || 'DB query failed',
                        hint: 'Run migration 006_ai_interaction_logs.sql to create the table',
                        logs: [],
                        total: 0,
                    });
                }
            }
            catch {
                if (source === 'db') {
                    return Response.json({
                        source: 'database',
                        error: 'Database table does not exist yet',
                        hint: 'Run migration 006_ai_interaction_logs.sql to create the table',
                        logs: [],
                        total: 0,
                    });
                }
            }
        }
        const result = readLogsFromFile({
            limit,
            offset,
            type: type || undefined,
            errorsOnly,
            search: search || undefined,
        });
        let logs = result.logs;
        if (model) {
            logs = logs.filter(l => l.model === model);
        }
        if (from) {
            logs = logs.filter(l => l.created_at >= from);
        }
        if (to) {
            logs = logs.filter(l => l.created_at <= to);
        }
        return Response.json({
            source: 'file',
            logs,
            total: result.total,
            limit,
            offset,
        });
    }
    catch (error) {
        console.error('AI Logs API error:', error);
        return new Response('Internal Server Error', { status: 500 });
    }
}
