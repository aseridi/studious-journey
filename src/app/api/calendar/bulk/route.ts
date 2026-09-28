import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { DEFAULT_TIMEZONE } from '@/lib/dates';
import { shiftEvents, setEventTimes, normaliseClock, type BulkEvent } from '@/lib/calendar/bulk';
interface BulkBody {
    courseId: string;
    eventType?: string;
    action: 'shift' | 'setTime' | 'delete';
    minutes?: number;
    startTime?: string;
    endTime?: string;
    preview?: boolean;
}
export async function PATCH(request: Request) {
    try {
        const supabase = await createClient();
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        let body: BulkBody;
        try {
            body = await request.json();
        }
        catch {
            return NextResponse.json({ error: 'Body must be valid JSON' }, { status: 400 });
        }
        if (!body.courseId) {
            return NextResponse.json({ error: 'courseId is required' }, { status: 400 });
        }
        const { data: course } = await supabase
            .from('courses')
            .select('id, name')
            .eq('id', body.courseId)
            .eq('user_id', user.id)
            .single();
        if (!course) {
            return NextResponse.json({ error: 'Course not found' }, { status: 404 });
        }
        let query = supabase
            .from('calendar_events')
            .select('id, title, start_time, end_time')
            .eq('course_id', body.courseId)
            .eq('user_id', user.id)
            .order('start_time', { ascending: true });
        if (body.eventType)
            query = query.eq('event_type', body.eventType);
        const { data: events, error: readError } = await query;
        if (readError) {
            console.error('Bulk read failed:', readError);
            return NextResponse.json({ error: readError.message }, { status: 500 });
        }
        if (!events || events.length === 0) {
            return NextResponse.json({ matched: 0, changed: 0, events: [] });
        }
        if (body.action === 'delete') {
            if (body.preview) {
                return NextResponse.json({ matched: events.length, changed: 0, events });
            }
            const { data: deleted, error } = await supabase
                .from('calendar_events')
                .delete()
                .eq('course_id', body.courseId)
                .eq('user_id', user.id)
                .in('id', events.map(e => e.id))
                .select('id');
            if (error) {
                console.error('Bulk delete failed:', error);
                return NextResponse.json({ error: error.message }, { status: 500 });
            }
            return NextResponse.json({ matched: events.length, changed: deleted?.length ?? 0 });
        }
        let changes;
        if (body.action === 'shift') {
            if (typeof body.minutes !== 'number' || !Number.isFinite(body.minutes)) {
                return NextResponse.json({ error: 'minutes must be a number' }, { status: 400 });
            }
            if (body.minutes === 0) {
                return NextResponse.json({ matched: events.length, changed: 0, events });
            }
            changes = shiftEvents(events as BulkEvent[], body.minutes);
        }
        else if (body.action === 'setTime') {
            const start = body.startTime ? normaliseClock(body.startTime) : null;
            if (!start) {
                return NextResponse.json({ error: 'startTime must be a 24-hour clock time such as "13:10"' }, { status: 400 });
            }
            const end = body.endTime ? normaliseClock(body.endTime) : null;
            if (body.endTime && !end) {
                return NextResponse.json({ error: 'endTime must be a 24-hour clock time such as "14:30"' }, { status: 400 });
            }
            const { data: profile } = await supabase
                .from('profiles')
                .select('timezone')
                .eq('id', user.id)
                .single();
            changes = setEventTimes(events as BulkEvent[], profile?.timezone || DEFAULT_TIMEZONE, start, end);
        }
        else {
            return NextResponse.json({ error: 'action must be shift, setTime or delete' }, { status: 400 });
        }
        const before = new Map(events.map(e => [e.id, e]));
        if (body.preview) {
            return NextResponse.json({
                matched: events.length,
                changed: 0,
                events: changes.map(c => ({
                    id: c.id,
                    title: before.get(c.id)?.title ?? null,
                    from: before.get(c.id)?.start_time ?? null,
                    to: c.start_time,
                })),
            });
        }
        const errors: string[] = [];
        let changed = 0;
        for (const c of changes) {
            const { error } = await supabase
                .from('calendar_events')
                .update({ start_time: c.start_time, end_time: c.end_time })
                .eq('id', c.id)
                .eq('user_id', user.id);
            if (error)
                errors.push(`${c.id}: ${error.message}`);
            else
                changed++;
        }
        return NextResponse.json({
            matched: events.length,
            changed,
            ok: errors.length === 0,
            errors,
        });
    }
    catch (error) {
        console.error('Bulk calendar error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
