import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import { processPendingNotifications, backfillMissingNotifications } from '@/lib/notifications/engine';
function verifyCronSecret(request: NextRequest): boolean {
    const authHeader = request.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET;
    if (!cronSecret) {
        console.warn('CRON_SECRET not set - allowing request in development');
        return true;
    }
    return authHeader === `Bearer ${cronSecret}`;
}
export async function GET(request: NextRequest) {
    if (!verifyCronSecret(request)) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    try {
        const supabase = createAdminClient();
        const backfill = await backfillMissingNotifications(supabase);
        const results = await processPendingNotifications(supabase);
        const successCount = results.filter(r => r.success).length;
        const failureCount = results.filter(r => !r.success).length;
        return NextResponse.json({
            success: true,
            backfilled: backfill,
            processed: results.length,
            sent: successCount,
            failed: failureCount,
            results
        });
    }
    catch (error) {
        console.error('Notification processing error:', error);
        return NextResponse.json({ error: 'Failed to process notifications' }, { status: 500 });
    }
}
export async function POST(request: NextRequest) {
    return GET(request);
}
