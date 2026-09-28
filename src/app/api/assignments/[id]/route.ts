import { NextRequest, NextResponse } from 'next/server';
import { rescheduleNotifications, cancelAssignmentNotifications } from '@/lib/notifications/engine';
import type { AssignmentUpdate } from '@/types/database';
import { createClient } from '@/lib/supabase/server';
import { assignmentSchema } from '@/lib/validations/assignment';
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
        const { data: assignment, error } = await supabase
            .from('assignments')
            .select(`
        *,
        course:courses(id, name, color, code, professor),
        brief:materials!assignments_material_id_fkey(id, title, raw_text, processing_error)
      `)
            .eq('id', id)
            .eq('user_id', user.id)
            .single();
        if (error) {
            if (error.code === 'PGRST116') {
                return NextResponse.json({ error: 'Assignment not found' }, { status: 404 });
            }
            console.error('Error fetching assignment:', error);
            return NextResponse.json({ error: 'Failed to fetch assignment' }, { status: 500 });
        }
        if (assignment.status !== 'completed' &&
            assignment.status !== 'overdue' &&
            assignment.due_date &&
            new Date(assignment.due_date) < new Date()) {
            await supabase
                .from('assignments')
                .update({ status: 'overdue' })
                .eq('id', id);
            assignment.status = 'overdue';
        }
        return NextResponse.json({ assignment });
    }
    catch (error) {
        console.error('Assignment GET error:', error);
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
            .from('assignments')
            .select('id, status')
            .eq('id', id)
            .eq('user_id', user.id)
            .single();
        if (fetchError || !existing) {
            return NextResponse.json({ error: 'Assignment not found' }, { status: 404 });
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
        if (status !== 'completed') {
            if (dueDate && new Date(dueDate) < new Date()) {
                status = 'overdue';
            }
            else if (status === 'overdue') {
                status = 'pending';
            }
        }
        const assignmentData = {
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
            .update(assignmentData)
            .eq('id', id)
            .select(`
        *,
        course:courses(id, name, color, code)
      `)
            .single();
        if (error) {
            console.error('Error updating assignment:', error);
            return NextResponse.json({ error: 'Failed to update assignment' }, { status: 500 });
        }
        try {
            await rescheduleNotifications(supabase, assignment);
        }
        catch (e) {
            console.error('[assignments] could not reschedule reminders:', e);
        }
        return NextResponse.json({ assignment });
    }
    catch (error) {
        console.error('Assignment PUT error:', error);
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
            .from('assignments')
            .select('*')
            .eq('id', id)
            .eq('user_id', user.id)
            .single();
        if (fetchError || !existing) {
            return NextResponse.json({ error: 'Assignment not found' }, { status: 404 });
        }
        const body = await request.json();
        const allowedFields = ['status', 'priority', 'notes'] as const;
        const updateData: AssignmentUpdate = {};
        for (const field of allowedFields) {
            if (body[field] !== undefined) {
                updateData[field] = body[field];
            }
        }
        if (body.status === 'completed' && existing.status !== 'completed') {
            updateData.completed_at = new Date().toISOString();
        }
        if (Object.keys(updateData).length === 0) {
            return NextResponse.json({ error: 'No valid fields to update' }, { status: 400 });
        }
        const { data: assignment, error } = await supabase
            .from('assignments')
            .update(updateData)
            .eq('id', id)
            .select(`
        *,
        course:courses(id, name, color, code)
      `)
            .single();
        if (error) {
            console.error('Error updating assignment:', error);
            return NextResponse.json({ error: 'Failed to update assignment' }, { status: 500 });
        }
        return NextResponse.json({ assignment });
    }
    catch (error) {
        console.error('Assignment PATCH error:', error);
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
        try {
            await cancelAssignmentNotifications(supabase, id);
        }
        catch (e) {
            console.error('[assignments] could not cancel reminders:', e);
        }
        const { error } = await supabase
            .from('assignments')
            .delete()
            .eq('id', id)
            .eq('user_id', user.id);
        if (error) {
            console.error('Error deleting assignment:', error);
            return NextResponse.json({ error: 'Failed to delete assignment' }, { status: 500 });
        }
        return NextResponse.json({ success: true });
    }
    catch (error) {
        console.error('Assignment DELETE error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
