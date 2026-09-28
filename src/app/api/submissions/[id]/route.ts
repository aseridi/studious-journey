import { NextRequest, NextResponse } from 'next/server';
import type { WorkSubmissionUpdate } from '@/types/database';
import { createClient } from '@/lib/supabase/server';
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
        const { data: submission, error } = await supabase
            .from('work_submissions')
            .select(`
        *,
        assignment:assignments(
          id,
          title,
          description,
          course:courses(id, name, color, code)
        )
      `)
            .eq('id', id)
            .eq('user_id', user.id)
            .single();
        if (error || !submission) {
            return NextResponse.json({ error: 'Submission not found' }, { status: 404 });
        }
        return NextResponse.json({ submission });
    }
    catch (error) {
        console.error('Submission GET error:', error);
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
        const { data: existingSubmission, error: fetchError } = await supabase
            .from('work_submissions')
            .select('id')
            .eq('id', id)
            .eq('user_id', user.id)
            .single();
        if (fetchError || !existingSubmission) {
            return NextResponse.json({ error: 'Submission not found' }, { status: 404 });
        }
        const body = await request.json();
        const updateData: WorkSubmissionUpdate = {};
        if (body.content !== undefined) {
            updateData.content = body.content;
        }
        if (body.submissionType !== undefined) {
            updateData.submission_type = body.submissionType;
        }
        const { data: submission, error } = await supabase
            .from('work_submissions')
            .update(updateData)
            .eq('id', id)
            .select(`
        *,
        assignment:assignments(id, title)
      `)
            .single();
        if (error) {
            console.error('Error updating submission:', error);
            return NextResponse.json({ error: 'Failed to update submission' }, { status: 500 });
        }
        return NextResponse.json({ submission });
    }
    catch (error) {
        console.error('Submission PUT error:', error);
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
        const { data: existingSubmission, error: fetchError } = await supabase
            .from('work_submissions')
            .select('id, file_path')
            .eq('id', id)
            .eq('user_id', user.id)
            .single();
        if (fetchError || !existingSubmission) {
            return NextResponse.json({ error: 'Submission not found' }, { status: 404 });
        }
        if (existingSubmission.file_path) {
            await supabase.storage
                .from('submissions')
                .remove([existingSubmission.file_path]);
        }
        const { error } = await supabase
            .from('work_submissions')
            .delete()
            .eq('id', id);
        if (error) {
            console.error('Error deleting submission:', error);
            return NextResponse.json({ error: 'Failed to delete submission' }, { status: 500 });
        }
        return NextResponse.json({ success: true });
    }
    catch (error) {
        console.error('Submission DELETE error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
