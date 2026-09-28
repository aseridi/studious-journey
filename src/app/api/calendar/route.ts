import { NextRequest, NextResponse } from 'next/server';
import type { CalendarEventInsert } from '@/types/database';
import { createClient } from '@/lib/supabase/server';
import { calendarEventSchema } from '@/lib/validations/calendar';
export async function GET(request: NextRequest) {
    try {
        const supabase = await createClient();
        const { data: { user }, error: authError, } = await supabase.auth.getUser();
        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        const { searchParams } = new URL(request.url);
        const startDate = searchParams.get('start');
        const endDate = searchParams.get('end');
        const courseId = searchParams.get('courseId');
        const eventType = searchParams.get('type');
        const includeAssignments = searchParams.get('includeAssignments') !== 'false';
        let eventsQuery = supabase
            .from('calendar_events')
            .select(`
        *,
        course:courses!inner(id, name, color, code, is_active)
      `)
            .eq('user_id', user.id)
            .eq('courses.is_active', true)
            .order('start_time', { ascending: true });
        if (startDate) {
            eventsQuery = eventsQuery.gte('start_time', startDate);
        }
        if (endDate) {
            eventsQuery = eventsQuery.lte('start_time', endDate);
        }
        if (courseId) {
            eventsQuery = eventsQuery.eq('course_id', courseId);
        }
        if (eventType) {
            eventsQuery = eventsQuery.eq('event_type', eventType);
        }
        const { data: events, error: eventsError } = await eventsQuery;
        if (eventsError) {
            console.error('Error fetching events:', eventsError);
            return NextResponse.json({ error: 'Failed to fetch events' }, { status: 500 });
        }
        let looseEvents: any[] = [];
        if (!courseId) {
            let looseQuery = supabase
                .from('calendar_events')
                .select('*')
                .eq('user_id', user.id)
                .is('course_id', null)
                .order('start_time', { ascending: true });
            if (startDate)
                looseQuery = looseQuery.gte('start_time', startDate);
            if (endDate)
                looseQuery = looseQuery.lte('start_time', endDate);
            if (eventType)
                looseQuery = looseQuery.eq('event_type', eventType);
            const { data, error } = await looseQuery;
            if (error) {
                console.error('Error fetching events without a course:', error);
            }
            else {
                looseEvents = data ?? [];
            }
        }
        let assignments: any[] = [];
        if (includeAssignments) {
            let assignmentsQuery = supabase
                .from('assignments')
                .select(`
          *,
          course:courses!inner(id, name, color, code, is_active)
        `)
                .eq('user_id', user.id)
                .eq('courses.is_active', true)
                .not('due_date', 'is', null)
                .order('due_date', { ascending: true });
            if (startDate) {
                assignmentsQuery = assignmentsQuery.gte('due_date', startDate);
            }
            if (endDate) {
                assignmentsQuery = assignmentsQuery.lte('due_date', endDate);
            }
            if (courseId) {
                assignmentsQuery = assignmentsQuery.eq('course_id', courseId);
            }
            const { data: assignmentsData, error: assignmentsError } = await assignmentsQuery;
            if (!assignmentsError && assignmentsData) {
                assignments = assignmentsData.map((assignment) => ({
                    id: assignment.id,
                    title: assignment.title,
                    description: assignment.description,
                    start_time: assignment.due_date,
                    end_time: assignment.due_date,
                    event_type: 'assignment',
                    is_all_day: false,
                    course_id: assignment.course_id,
                    course: assignment.course,
                    assignment_id: assignment.id,
                    is_assignment: true,
                    status: assignment.status,
                    priority: assignment.priority,
                }));
            }
        }
        const allItems = [...(events || []), ...looseEvents, ...assignments].sort((a, b) => {
            const dateA = new Date(a.start_time).getTime();
            const dateB = new Date(b.start_time).getTime();
            return dateA - dateB;
        });
        return NextResponse.json({ events: allItems });
    }
    catch (error) {
        console.error('Calendar GET error:', error);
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
        const eventData: CalendarEventInsert = {
            user_id: user.id,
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
            .insert(eventData)
            .select(`
        *,
        course:courses(id, name, color, code)
      `)
            .single();
        if (error) {
            console.error('Error creating event:', error);
            return NextResponse.json({ error: 'Failed to create event' }, { status: 500 });
        }
        return NextResponse.json({ event }, { status: 201 });
    }
    catch (error) {
        console.error('Calendar POST error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
