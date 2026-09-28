import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
export async function GET(request: NextRequest) {
    try {
        const supabase = await createClient();
        const { data: { user }, error: authError, } = await supabase.auth.getUser();
        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        const { searchParams } = new URL(request.url);
        const isRead = searchParams.get('isRead');
        const limit = parseInt(searchParams.get('limit') || '50');
        const offset = parseInt(searchParams.get('offset') || '0');
        const now = new Date().toISOString();
        const dueNow = `scheduled_for.is.null,scheduled_for.lte.${now}`;
        let query = supabase
            .from('notifications')
            .select('*', { count: 'exact' })
            .eq('user_id', user.id)
            .or(dueNow)
            .order('scheduled_for', { ascending: false, nullsFirst: true });
        if (isRead === 'true') {
            query = query.eq('is_read', true);
        }
        else if (isRead === 'false') {
            query = query.eq('is_read', false);
        }
        query = query.range(offset, offset + limit - 1);
        const { data: notifications, error, count } = await query;
        if (error) {
            console.error('Error fetching notifications:', error);
            return NextResponse.json({ error: 'Failed to fetch notifications' }, { status: 500 });
        }
        const { count: unreadCount } = await supabase
            .from('notifications')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', user.id)
            .or(dueNow)
            .eq('is_read', false);
        return NextResponse.json({
            notifications,
            total: count,
            unreadCount: unreadCount || 0,
            limit,
            offset,
        });
    }
    catch (error) {
        console.error('Notifications GET error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
export async function POST(request: NextRequest) {
    try {
        const supabase = await createClient();
        const { data: { user }, error: authError, } = await supabase.auth.getUser();
        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        const body = await request.json();
        const { ids, markAllRead } = body;
        if (markAllRead) {
            const { error } = await supabase
                .from('notifications')
                .update({ is_read: true, read_at: new Date().toISOString() })
                .eq('user_id', user.id)
                .eq('is_read', false);
            if (error) {
                console.error('Error marking all as read:', error);
                return NextResponse.json({ error: 'Failed to mark notifications as read' }, { status: 500 });
            }
            return NextResponse.json({ success: true, message: 'All notifications marked as read' });
        }
        if (!ids || !Array.isArray(ids) || ids.length === 0) {
            return NextResponse.json({ error: 'Notification IDs are required' }, { status: 400 });
        }
        const { error } = await supabase
            .from('notifications')
            .update({ is_read: true, read_at: new Date().toISOString() })
            .eq('user_id', user.id)
            .in('id', ids);
        if (error) {
            console.error('Error marking as read:', error);
            return NextResponse.json({ error: 'Failed to mark notifications as read' }, { status: 500 });
        }
        return NextResponse.json({ success: true });
    }
    catch (error) {
        console.error('Notifications POST error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
