import { NextRequest, NextResponse } from 'next/server';
import type { CalendarEventUpdate } from '@/types/database';
import { createClient } from '@/lib/supabase/server';
import { calendarEventSchema } from '@/lib/validations/calendar';
export async function GET(request: NextRequest, { params }: {
    params: Promise<{
        id: string;
    }>;
}) {
    try {
        const { id } = await params;
        const supabase = await createClient();
        const { data: { user }, error: authError, } = await supabase.auth.getUser();
        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        const { data: event, error } = await supabase
            .from('calendar_events')
            .select(`
        *,
        course:courses(id, name, color, code)
      `)
            .eq('id', id)
            .eq('user_id', user.id)
            .single();
        if (error) {
            if (error.code === 'PGRST116') {
                return NextResponse.json({ error: 'Event not found' }, { status: 404 });
            }
            console.error('Error fetching event:', error);
            return NextResponse.json({ error: 'Failed to fetch event' }, { status: 500 });
        }
        return NextResponse.json({ event });
    }
    catch (error) {
        console.error('Calendar GET error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
export async function PUT(request: NextRequest, { params }: {
    params: Promise<{
        id: string;
    }>;
}) {
    try {
        const { id } = await params;
        const supabase = await createClient();
        const { data: { user }, error: authError, } = await supabase.auth.getUser();
        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        const { data: existing, error: fetchError } = await supabase
            .from('calendar_events')
            .select('id')
            .eq('id', id)
            .eq('user_id', user.id)
            .single();
        if (fetchError || !existing) {
            return NextResponse.json({ error: 'Event not found' }, { status: 404 });
        }
        const body = await request.json();
        const validationResult = calendarEventSchema.safeParse(body);
        if (!validationResult.success) {
            return NextResponse.json({ error: 'Validation failed', details: validationResult.error.flatten() }, { status: 400 });
        }
        const data = validationResult.data;
        let startTime = data.startDate;
        let endTime = data.endDate || data.startDate;
        if (!data.isAllDay) {
            if (data.startTime) {
                startTime = `${data.startDate}T${data.startTime}:00`;
            }
            if (data.endTime) {
                endTime = `${data.endDate || data.startDate}T${data.endTime}:00`;
            }
            else if (data.startTime) {
                const [hours, minutes] = data.startTime.split(':').map(Number);
                const endHours = (hours + 1) % 24;
                endTime = `${data.endDate || data.startDate}T${String(endHours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:00`;
            }
        }
        const eventData: CalendarEventUpdate = {
            title: data.title,
            description: data.description || null,
            event_type: data.eventType,
            start_time: startTime,
            end_time: endTime,
            is_all_day: data.isAllDay,
            course_id: data.courseId || null,
            assignment_id: data.assignmentId || null,
            location: data.location || null,
            recurrence: data.recurrence || null,
            reminder_minutes: data.reminder?.enabled ? data.reminder.minutesBefore : null,
        };
        const { data: event, error } = await supabase
            .from('calendar_events')
            .update(eventData)
            .eq('id', id)
            .select(`
        *,
        course:courses(id, name, color, code)
      `)
            .single();
        if (error) {
            console.error('Error updating event:', error);
            return NextResponse.json({ error: 'Failed to update event' }, { status: 500 });
        }
        return NextResponse.json({ event });
    }
    catch (error) {
        console.error('Calendar PUT error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
export async function PATCH(request: NextRequest, { params }: {
    params: Promise<{
        id: string;
    }>;
}) {
    try {
        const { id } = await params;
        const supabase = await createClient();
        const { data: { user }, error: authError, } = await supabase.auth.getUser();
        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        const { data: existing, error: fetchError } = await supabase
            .from('calendar_events')
            .select('*')
            .eq('id', id)
            .eq('user_id', user.id)
            .single();
        if (fetchError || !existing) {
            return NextResponse.json({ error: 'Event not found' }, { status: 404 });
        }
        const body = await request.json();
        const allowedFields = ['start_time', 'end_time', 'is_all_day'] as const;
        const updateData: CalendarEventUpdate = {};
        for (const field of allowedFields) {
            if (body[field] !== undefined) {
                updateData[field] = body[field];
            }
        }
        if (Object.keys(updateData).length === 0) {
            return NextResponse.json({ error: 'No valid fields to update' }, { status: 400 });
        }
        const { data: event, error } = await supabase
            .from('calendar_events')
            .update(updateData)
            .eq('id', id)
            .select(`
        *,
        course:courses(id, name, color, code)
      `)
            .single();
        if (error) {
            console.error('Error updating event:', error);
            return NextResponse.json({ error: 'Failed to update event' }, { status: 500 });
        }
        return NextResponse.json({ event });
    }
    catch (error) {
        console.error('Calendar PATCH error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
export async function DELETE(request: NextRequest, { params }: {
    params: Promise<{
        id: string;
    }>;
}) {
    try {
        const { id } = await params;
        const supabase = await createClient();
        const { data: { user }, error: authError, } = await supabase.auth.getUser();
        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        const { error } = await supabase
            .from('calendar_events')
            .delete()
            .eq('id', id)
            .eq('user_id', user.id);
        if (error) {
            console.error('Error deleting event:', error);
            return NextResponse.json({ error: 'Failed to delete event' }, { status: 500 });
        }
        return NextResponse.json({ success: true });
    }
    catch (error) {
        console.error('Calendar DELETE error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
