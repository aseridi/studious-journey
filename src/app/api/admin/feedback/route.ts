import { NextRequest, NextResponse } from 'next/server';
import { isAdminEmail } from '@/lib/admin';
import type { FeedbackUpdate } from '@/types/database';
import { createClient, createAdminClient } from '@/lib/supabase/server';
export async function GET(request: NextRequest) {
    try {
        const supabase = await createClient();
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError || !user || !isAdminEmail(user.email)) {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
        }
        const adminClient = createAdminClient();
        const { data: feedback, error } = await adminClient
            .from('feedback')
            .select(`
        *,
        profiles:user_id (full_name, email)
      `)
            .order('created_at', { ascending: false });
        if (error) {
            console.error('Error fetching feedback:', error);
            return NextResponse.json({ error: 'Failed to fetch feedback' }, { status: 500 });
        }
        const unread = (feedback ?? []).filter((f: {
            read_at: string | null;
        }) => f.read_at === null).length;
        return NextResponse.json({ feedback, unread });
    }
    catch (error) {
        console.error('Admin feedback error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
export async function PATCH(request: NextRequest) {
    try {
        const supabase = await createClient();
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError || !user || !isAdminEmail(user.email)) {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
        }
        const body = await request.json().catch(() => null);
        if (!body) {
            return NextResponse.json({ error: 'Body must be valid JSON' }, { status: 400 });
        }
        const adminClient = createAdminClient();
        const now = new Date().toISOString();
        if (body.markAllRead) {
            const { error } = await adminClient
                .from('feedback')
                .update({ read_at: now })
                .is('read_at', null);
            if (error) {
                return NextResponse.json({ error: 'Failed to mark read' }, { status: 500 });
            }
            return NextResponse.json({ success: true, unread: 0 });
        }
        if (!body.id) {
            return NextResponse.json({ error: 'id or markAllRead is required' }, { status: 400 });
        }
        const update: FeedbackUpdate = { read_at: now };
        if (typeof body.resolved === 'boolean') {
            update.resolved_at = body.resolved ? now : null;
        }
        if (typeof body.notes === 'string') {
            update.admin_notes = body.notes;
        }
        const { data, error } = await adminClient
            .from('feedback')
            .update(update)
            .eq('id', body.id)
            .select()
            .single();
        if (error) {
            return NextResponse.json({ error: 'Failed to update feedback' }, { status: 500 });
        }
        return NextResponse.json({ success: true, feedback: data });
    }
    catch (error) {
        console.error('Admin feedback PATCH error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
