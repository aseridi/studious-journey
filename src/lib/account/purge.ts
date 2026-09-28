import type { SupabaseClient } from '@supabase/supabase-js';
import { purgeUserPrefix, type BucketPurge } from './storage';
export const USER_BUCKETS = ['materials', 'submissions', 'feedback-screenshots'] as const;
const USER_TABLES = [
    'chat_messages',
    'chat_sessions',
    'material_embeddings',
    'material_analysis',
    'work_submissions',
    'notifications',
    'calendar_events',
    'assignments',
    'materials',
    'student_context',
    'feedback',
    'ai_interaction_logs',
    'courses',
] as const;
export interface PurgeReport {
    userId: string;
    tables: {
        table: string;
        deleted: number;
        error: string | null;
    }[];
    buckets: BucketPurge[];
    accountDeleted: boolean;
    errors: string[];
    ok: boolean;
}
async function deleteEmbeddings(admin: SupabaseClient, userId: string): Promise<{
    deleted: number;
    error: string | null;
}> {
    const { data: courses, error: coursesError } = await admin
        .from('courses')
        .select('id')
        .eq('user_id', userId);
    if (coursesError)
        return { deleted: 0, error: coursesError.message };
    if (!courses || courses.length === 0)
        return { deleted: 0, error: null };
    const { data, error } = await admin
        .from('material_embeddings')
        .delete()
        .in('course_id', courses.map(c => c.id))
        .select('id');
    return { deleted: data?.length ?? 0, error: error?.message ?? null };
}
export async function purgeUserContent(admin: SupabaseClient, userId: string): Promise<PurgeReport> {
    const report: PurgeReport = {
        userId,
        tables: [],
        buckets: [],
        accountDeleted: false,
        errors: [],
        ok: true,
    };
    for (const bucket of USER_BUCKETS) {
        const result = await purgeUserPrefix(admin, bucket, userId);
        report.buckets.push(result);
        report.errors.push(...result.errors);
    }
    for (const table of USER_TABLES) {
        if (table === 'material_embeddings') {
            const { deleted, error } = await deleteEmbeddings(admin, userId);
            report.tables.push({ table, deleted, error });
            if (error)
                report.errors.push(`${table}: ${error}`);
            continue;
        }
        const { data, error } = await admin
            .from(table)
            .delete()
            .eq('user_id', userId)
            .select('id');
        report.tables.push({
            table,
            deleted: data?.length ?? 0,
            error: error?.message ?? null,
        });
        if (error)
            report.errors.push(`${table}: ${error.message}`);
    }
    report.ok = report.errors.length === 0;
    return report;
}
export async function deleteAccount(admin: SupabaseClient, userId: string): Promise<PurgeReport> {
    const report = await purgeUserContent(admin, userId);
    if (!report.ok) {
        report.errors.push('Account not deleted: clearing the user\'s data did not fully succeed. ' +
            'Resolve the errors above and retry, or the account\'s files would be ' +
            'orphaned with no way to identify them.');
        return report;
    }
    const { error } = await admin.auth.admin.deleteUser(userId);
    if (error) {
        report.errors.push(`deleting auth user: ${error.message}`);
        report.ok = false;
        return report;
    }
    report.accountDeleted = true;
    return report;
}
