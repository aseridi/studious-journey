import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { submissionSchema } from '@/lib/validations/submission';
import { validateWorkSubmission } from '@/lib/ai/services';
export async function GET(request: NextRequest) {
    try {
        const supabase = await createClient();
        const { data: { user }, error: authError, } = await supabase.auth.getUser();
        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        const { searchParams } = new URL(request.url);
        const assignmentId = searchParams.get('assignmentId');
        const isValid = searchParams.get('isValid');
        const limit = parseInt(searchParams.get('limit') || '50');
        const offset = parseInt(searchParams.get('offset') || '0');
        let query = supabase
            .from('work_submissions')
            .select(`
        *,
        assignment:assignments(id, title, course_id)
      `, { count: 'exact' })
            .eq('user_id', user.id)
            .order('submitted_at', { ascending: false });
        if (assignmentId) {
            query = query.eq('assignment_id', assignmentId);
        }
        if (isValid === 'true') {
            query = query.eq('is_valid', true);
        }
        else if (isValid === 'false') {
            query = query.eq('is_valid', false);
        }
        query = query.range(offset, offset + limit - 1);
        const { data: submissions, error, count } = await query;
        if (error) {
            console.error('Error fetching submissions:', error);
            return NextResponse.json({ error: 'Failed to fetch submissions' }, { status: 500 });
        }
        return NextResponse.json({
            submissions,
            total: count,
            limit,
            offset,
        });
    }
    catch (error) {
        console.error('Submissions GET error:', error);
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
        const validationResult = submissionSchema.safeParse(body);
        if (!validationResult.success) {
            return NextResponse.json({ error: 'Validation failed', details: validationResult.error.flatten() }, { status: 400 });
        }
        const data = validationResult.data;
        const { data: assignment, error: assignmentError } = await supabase
            .from('assignments')
            .select('*')
            .eq('id', data.assignmentId)
            .eq('user_id', user.id)
            .single();
        if (assignmentError || !assignment) {
            return NextResponse.json({ error: 'Assignment not found' }, { status: 404 });
        }
        let validationScore = 0;
        let isValid = false;
        let feedback = '';
        let suggestions: string[] = [];
        try {
            const validation = await validateWorkSubmission(assignment, data.content, data.submissionType as 'code' | 'text' | 'summary' | 'notes');
            validationScore = validation.score;
            isValid = validation.is_valid || validation.score >= 0.5;
            feedback = validation.feedback;
            suggestions = validation.suggestions || [];
        }
        catch (aiError) {
            console.error('AI validation failed, using fallback:', aiError);
            const wordCount = data.content.trim().split(/\s+/).length;
            validationScore = Math.min(wordCount / 200, 0.6);
            isValid = validationScore >= 0.5;
            feedback = 'Automated check completed (AI analysis unavailable). Score is based on content length only.';
        }
        const submissionData = {
            user_id: user.id,
            assignment_id: data.assignmentId,
            content: data.content,
            submission_type: data.submissionType,
            file_path: data.filePath || null,
            file_name: data.fileName || null,
            validation_score: validationScore,
            is_valid: isValid,
        };
        const { data: submission, error } = await supabase
            .from('work_submissions')
            .insert(submissionData)
            .select(`
        *,
        assignment:assignments(id, title)
      `)
            .single();
        if (error) {
            console.error('Error creating submission:', error);
            return NextResponse.json({ error: 'Failed to create submission' }, { status: 500 });
        }
        if (assignment.status !== 'completed') {
            const newStatus = validationScore >= 0.8 ? 'submitted' :
                validationScore >= 0.4 ? 'in_progress' : assignment.status;
            if (newStatus !== assignment.status) {
                await supabase
                    .from('assignments')
                    .update({ status: newStatus })
                    .eq('id', data.assignmentId);
            }
        }
        return NextResponse.json({
            submission,
            validationFeedback: {
                score: validationScore,
                isValid,
                feedback,
                suggestions,
                message: validationScore >= 0.8
                    ? 'Great work! Your submission looks substantial.'
                    : validationScore >= 0.5
                        ? 'Good start! There may be room for improvement.'
                        : 'Your submission may need more work. Review the suggestions below.',
            },
        }, { status: 201 });
    }
    catch (error) {
        console.error('Submissions POST error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
