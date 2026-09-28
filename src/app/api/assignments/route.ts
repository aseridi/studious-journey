import { NextRequest, NextResponse } from 'next/server';
import { scheduleAssignmentNotifications } from '@/lib/notifications/engine';
import { createClient } from '@/lib/supabase/server';
import { assignmentSchema } from '@/lib/validations/assignment';
export async function GET(request: NextRequest) {
    try {
        const supabase = await createClient();
        const { data: { user }, error: authError, } = await supabase.auth.getUser();
        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        const { searchParams } = new URL(request.url);
        const courseId = searchParams.get('courseId');
        const status = searchParams.get('status');
        const priority = searchParams.get('priority');
        const search = searchParams.get('search');
        const sortBy = searchParams.get('sortBy') || 'due_date';
        const sortOrder = searchParams.get('sortOrder') || 'asc';
        const limit = parseInt(searchParams.get('limit') || '50');
        const offset = parseInt(searchParams.get('offset') || '0');
        let query = supabase
            .from('assignments')
            .select(`
        *,
        course:courses(id, name, color, code)
      `, { count: 'exact' })
            .eq('user_id', user.id);
        if (courseId) {
            query = query.eq('course_id', courseId);
        }
        if (status) {
            const statuses = status.split(',');
            if (statuses.length === 1) {
                query = query.eq('status', status);
            }
            else {
                query = query.in('status', statuses);
            }
        }
        if (priority) {
            query = query.eq('priority', priority);
        }
        if (search) {
            query = query.or(`title.ilike.%${search}%,description.ilike.%${search}%`);
        }
        const validSortFields = ['due_date', 'created_at', 'title', 'priority', 'status'];
        const sortField = validSortFields.includes(sortBy) ? sortBy : 'due_date';
        query = query.order(sortField, {
            ascending: sortOrder === 'asc',
            nullsFirst: false
        });
        query = query.range(offset, offset + limit - 1);
        const { data: assignments, error, count } = await query;
        if (error) {
            console.error('Error fetching assignments:', error);
            return NextResponse.json({ error: 'Failed to fetch assignments' }, { status: 500 });
        }
        const now = new Date();
        const overdueUpdates = assignments?.filter((a) => a.status !== 'completed' &&
            a.status !== 'overdue' &&
            a.due_date &&
            new Date(a.due_date) < now);
        if (overdueUpdates && overdueUpdates.length > 0) {
            supabase
                .from('assignments')
                .update({ status: 'overdue' })
                .in('id', overdueUpdates.map((a) => a.id))
                .then(() => { });
            assignments?.forEach((a) => {
                if (overdueUpdates.find((o) => o.id === a.id)) {
                    a.status = 'overdue';
                }
            });
        }
        return NextResponse.json({
            assignments,
            total: count,
            limit,
            offset,
        });
    }
    catch (error) {
        console.error('Assignments GET error:', error);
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
        const validationResult = assignmentSchema.safeParse(body);
        if (!validationResult.success) {
            return NextResponse.json({ error: 'Validation failed', details: validationResult.error.flatten() }, { status: 400 });
        }
        const data = validationResult.data;
        const { data: course, error: courseError } = await supabase
            .from('courses')
            .select('id')
            .eq('id', data.courseId)
            .eq('user_id', user.id)
            .single();
        if (courseError || !course) {
            return NextResponse.json({ error: 'Course not found' }, { status: 404 });
        }
        const dueDate = data.dueDate || null;
        if (!dueDate) {
            return NextResponse.json({ error: 'A due date is required' }, { status: 400 });
        }
        let status = data.status;
        if (new Date(dueDate) < new Date() && status !== 'completed') {
            status = 'overdue';
        }
        const assignmentData = {
            user_id: user.id,
            course_id: data.courseId,
            title: data.title,
            description: data.description || null,
            due_date: dueDate,
            status,
            priority: data.priority,
            estimated_minutes: data.estimatedMinutes || null,
            tags: data.tags || null,
            notes: data.notes || null,
        };
        const { data: assignment, error } = await supabase
            .from('assignments')
            .insert(assignmentData)
            .select(`
        *,
        course:courses(id, name, color, code)
      `)
            .single();
        if (error) {
            console.error('Error creating assignment:', error);
            return NextResponse.json({ error: 'Failed to create assignment' }, { status: 500 });
        }
        let scheduled = 0;
        try {
            scheduled = await scheduleAssignmentNotifications(supabase, assignment);
        }
        catch (e) {
            console.error('[assignments] could not schedule reminders:', e);
        }
        return NextResponse.json({ assignment, scheduled_reminders: scheduled }, { status: 201 });
    }
    catch (error) {
        console.error('Assignments POST error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
