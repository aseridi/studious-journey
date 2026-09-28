import { NextRequest, NextResponse } from 'next/server';
import type { AuthedRequest } from '@/lib/auth/getUser';
import { validateWorkSubmission, ValidationResult } from '@/lib/ai/services';
import { getAssignment, createWorkSubmission, updateWorkSubmission, updateAssignment } from '@/lib/supabase/queries';
export async function handleValidateSubmission(request: Request, auth: AuthedRequest): Promise<Response> {
    const { user, supabase } = auth;
    try {
        const body = await request.json();
        const { assignmentId, content, submissionType = 'text' } = body;
        if (!assignmentId || !content) {
            return NextResponse.json({ error: 'assignmentId and content are required' }, { status: 400 });
        }
        const assignment = await getAssignment(supabase, assignmentId);
        if (!assignment) {
            return NextResponse.json({ error: 'Assignment not found' }, { status: 404 });
        }
        if (assignment.user_id !== user.id) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
        }
        const wordCount = content.trim().split(/\s+/).length;
        const lineCount = content.split('\n').length;
        const submission = await createWorkSubmission(supabase, {
            assignment_id: assignmentId,
            user_id: user.id,
            submission_type: submissionType,
            content,
            word_count: wordCount,
            line_count: lineCount,
            is_valid: false
        });
        let assignmentBrief: string | null = null;
        if (assignment.material_id) {
            const { data: brief } = await supabase
                .from('materials')
                .select('raw_text, title')
                .eq('id', assignment.material_id)
                .single();
            assignmentBrief = brief?.raw_text ?? null;
            if (!assignmentBrief && brief) {
                console.warn(`[validate] material ${assignment.material_id} ("${brief.title}") has no ` +
                    `extracted text; validating against the title alone`);
            }
        }
        const validation: ValidationResult = await validateWorkSubmission(assignment, content, submissionType as any, assignmentBrief);
        await updateWorkSubmission(supabase, submission.id, {
            is_valid: true,
            validation_score: validation.score,
            validation_feedback: validation.feedback,
            validation_timestamp: new Date().toISOString(),
            silenced_notifications: validation.silence_notifications
        });
        if (validation.silence_notifications) {
            const newStatus = validation.score >= 0.8 ? 'submitted' : 'in_progress';
            await updateAssignment(supabase, assignmentId, {
                status: newStatus,
                work_submitted: true,
                work_validated: true,
                last_submission_at: new Date().toISOString(),
                notification_active: false,
            });
            await supabase
                .from('notifications')
                .delete()
                .eq('assignment_id', assignmentId)
                .eq('is_sent', false);
        }
        return NextResponse.json({
            success: true,
            submission: {
                id: submission.id,
                ...validation
            },
            assignment_status: validation.silence_notifications
                ? (validation.score >= 0.8 ? 'submitted' : 'in_progress')
                : 'not_started',
            notifications_silenced: validation.silence_notifications,
            message: validation.silence_notifications
                ? 'Great work! Notifications have been silenced.'
                : 'Please submit more substantial work to silence reminders.'
        });
    }
    catch (error) {
        console.error('Validation API error:', error);
        return NextResponse.json({ error: 'Failed to validate submission' }, { status: 500 });
    }
}
