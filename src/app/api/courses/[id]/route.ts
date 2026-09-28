import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { courseSchema } from '@/lib/validations/course';
interface RouteParams {
    params: Promise<{
        id: string;
    }>;
}
export async function GET(request: NextRequest, { params }: RouteParams) {
    try {
        const { id } = await params;
        const supabase = await createServerSupabaseClient();
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        const { data, error } = await supabase
            .from('courses')
            .select('*')
            .eq('id', id)
            .eq('user_id', user.id)
            .single();
        if (error) {
            if (error.code === 'PGRST116') {
                return NextResponse.json({ error: 'Course not found' }, { status: 404 });
            }
            console.error('Error fetching course:', error);
            return NextResponse.json({ error: 'Failed to fetch course' }, { status: 500 });
        }
        return NextResponse.json({ course: data });
    }
    catch (error) {
        console.error('Course GET error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
export async function PUT(request: NextRequest, { params }: RouteParams) {
    try {
        const { id } = await params;
        const supabase = await createServerSupabaseClient();
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        const { data: existing } = await supabase
            .from('courses')
            .select('id')
            .eq('id', id)
            .eq('user_id', user.id)
            .single();
        if (!existing) {
            return NextResponse.json({ error: 'Course not found' }, { status: 404 });
        }
        const body = await request.json();
        const result = courseSchema.safeParse(body);
        if (!result.success) {
            return NextResponse.json({ error: 'Validation failed', details: result.error.flatten() }, { status: 400 });
        }
        const { name, code, professor, description, color, startDate, endDate, schedule } = result.data;
        const { data, error } = await supabase
            .from('courses')
            .update({
            name,
            code: code || null,
            professor: professor || null,
            description: description || null,
            color: color || '#3B82F6',
            start_date: startDate || null,
            end_date: endDate || null,
            schedule: schedule || null,
        })
            .eq('id', id)
            .select()
            .single();
        if (error) {
            console.error('Error updating course:', error);
            return NextResponse.json({ error: 'Failed to update course' }, { status: 500 });
        }
        return NextResponse.json({ course: data });
    }
    catch (error) {
        console.error('Course PUT error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
export async function DELETE(request: NextRequest, { params }: RouteParams) {
    try {
        const { id } = await params;
        const supabase = await createServerSupabaseClient();
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        const { searchParams } = new URL(request.url);
        const permanent = searchParams.get('permanent') === 'true';
        const { data: existing } = await supabase
            .from('courses')
            .select('id')
            .eq('id', id)
            .eq('user_id', user.id)
            .single();
        if (!existing) {
            return NextResponse.json({ error: 'Course not found' }, { status: 404 });
        }
        if (permanent) {
            const { data: materials } = await supabase
                .from('materials')
                .select('file_path')
                .eq('course_id', id)
                .eq('user_id', user.id);
            const paths = (materials ?? [])
                .map(m => m.file_path)
                .filter((p): p is string => Boolean(p));
            const { data: courseAssignments } = await supabase
                .from('assignments')
                .select('id')
                .eq('course_id', id)
                .eq('user_id', user.id);
            let submissionPaths: string[] = [];
            if (courseAssignments && courseAssignments.length > 0) {
                const { data: submissions } = await supabase
                    .from('work_submissions')
                    .select('file_path')
                    .eq('user_id', user.id)
                    .in('assignment_id', courseAssignments.map(a => a.id));
                submissionPaths = (submissions ?? [])
                    .map(sub => sub.file_path)
                    .filter((p): p is string => Boolean(p));
            }
            let filesRemoved = 0;
            const fileErrors: string[] = [];
            if (submissionPaths.length > 0) {
                const { data: removed, error: subError } = await supabase.storage
                    .from('submissions')
                    .remove(submissionPaths);
                if (subError) {
                    console.error('Course delete: submission cleanup failed:', subError);
                    return NextResponse.json({
                        error: 'Could not remove the work submitted for this course, so nothing was ' +
                            'deleted. Try again.',
                        details: subError.message,
                    }, { status: 500 });
                }
                filesRemoved += removed?.length ?? submissionPaths.length;
            }
            if (paths.length > 0) {
                const { data: removed, error: storageError } = await supabase.storage
                    .from('materials')
                    .remove(paths);
                if (storageError) {
                    console.error('Course delete: storage cleanup failed:', storageError);
                    return NextResponse.json({
                        error: 'Could not remove this course\'s uploaded files, so nothing was deleted. ' +
                            'Try again, or remove the files from storage first.',
                        details: storageError.message,
                    }, { status: 500 });
                }
                filesRemoved += removed?.length ?? paths.length;
            }
            const { error } = await supabase
                .from('courses')
                .delete()
                .eq('id', id);
            if (error) {
                console.error('Error deleting course:', error);
                return NextResponse.json({ error: 'Failed to delete course' }, { status: 500 });
            }
            return NextResponse.json({
                message: 'Course permanently deleted',
                filesRemoved,
                fileErrors,
            });
        }
        else {
            const { error } = await supabase
                .from('courses')
                .update({ is_active: false })
                .eq('id', id);
            if (error) {
                console.error('Error archiving course:', error);
                return NextResponse.json({ error: 'Failed to archive course' }, { status: 500 });
            }
            return NextResponse.json({ message: 'Course archived' });
        }
    }
    catch (error) {
        console.error('Course DELETE error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
