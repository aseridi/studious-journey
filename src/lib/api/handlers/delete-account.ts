import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import { deleteAccount, purgeUserContent, type PurgeReport } from '@/lib/account/purge';
export const CONFIRMATION = 'DELETE';
function summarise(report: PurgeReport) {
    return {
        rows: report.tables.reduce((n, t) => n + t.deleted, 0),
        files: report.buckets.reduce((n, b) => n + b.removed, 0),
        tables: report.tables,
        buckets: report.buckets,
    };
}
export async function readConfirmation(request: Request): Promise<string | null> {
    try {
        const body = await request.json();
        return typeof body?.confirm === 'string' ? body.confirm : null;
    }
    catch {
        return null;
    }
}
export async function handleDeleteAccount(request: Request, targetUserId: string, targetEmail: string | null): Promise<Response> {
    const confirm = await readConfirmation(request);
    if (confirm !== CONFIRMATION) {
        return NextResponse.json({
            error: `This is irreversible. Send { "confirm": "${CONFIRMATION}" } to proceed.`,
        }, { status: 400 });
    }
    const admin = createAdminClient();
    const report = await deleteAccount(admin, targetUserId);
    if (!report.ok) {
        console.error('Account deletion failed', { targetUserId, errors: report.errors });
        return NextResponse.json({
            error: 'The account was not deleted. Nothing was left half-done that we could not report.',
            details: report.errors,
            cleared: summarise(report),
        }, { status: 500 });
    }
    return NextResponse.json({
        success: true,
        deleted: { id: targetUserId, email: targetEmail },
        cleared: summarise(report),
    });
}
export async function handleClearData(userId: string): Promise<Response> {
    const admin = createAdminClient();
    const report = await purgeUserContent(admin, userId);
    if (!report.ok) {
        console.error('Clear data failed', { userId, errors: report.errors });
        return NextResponse.json({
            error: 'Some data could not be cleared.',
            details: report.errors,
            cleared: summarise(report),
        }, { status: 500 });
    }
    return NextResponse.json({
        success: true,
        message: 'All your courses, materials, work and history have been deleted.',
        cleared: summarise(report),
    });
}
