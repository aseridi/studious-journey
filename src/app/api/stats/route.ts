import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { emptyDayBuckets, countByDay, toTrend } from '@/lib/stats/trend';
import { DEFAULT_TIMEZONE } from '@/lib/dates';
export const dynamic = 'force-dynamic';
export async function GET(request: NextRequest) {
    try {
        const supabase = await createClient();
        const { data: { user }, error: authError, } = await supabase.auth.getUser();
        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        const { searchParams } = new URL(request.url);
        const range = searchParams.get('range') || '30';
        const now = new Date();
        const { data: profile } = await supabase
            .from('profiles')
            .select('timezone')
            .eq('id', user.id)
            .single();
        const timezone = profile?.timezone || DEFAULT_TIMEZONE;
        const startDate = new Date(now);
        startDate.setDate(startDate.getDate() - parseInt(range));
        const { data: assignments } = await supabase
            .from('assignments')
            .select('id, status, priority, due_date, created_at, updated_at')
            .eq('user_id', user.id);
        const { data: submissions } = await supabase
            .from('work_submissions')
            .select('id, assignment_id, validation_score, is_valid, submitted_at, created_at')
            .eq('user_id', user.id)
            .gte('created_at', startDate.toISOString());
        const { data: courses } = await supabase
            .from('courses')
            .select('id, name, color')
            .eq('user_id', user.id)
            .eq('is_active', true);
        const { data: context } = await supabase
            .from('student_context')
            .select('total_study_hours, current_week')
            .eq('user_id', user.id)
            .is('course_id', null)
            .single();
        const totalAssignments = assignments?.length || 0;
        const completedAssignments = assignments?.filter(a => a.status === 'completed').length || 0;
        const inProgressAssignments = assignments?.filter(a => a.status === 'in_progress').length || 0;
        const overdueAssignments = assignments?.filter(a => {
            if (!a.due_date)
                return false;
            return new Date(a.due_date) < now && a.status !== 'completed' && a.status !== 'submitted';
        }).length || 0;
        const days = parseInt(range);
        const completions = countByDay((assignments ?? [])
            .filter(a => a.status === 'completed')
            .map(a => a.updated_at), emptyDayBuckets(days, timezone, now), timezone);
        const completionTrend = toTrend(completions.buckets);
        const submissionCounts = countByDay((submissions ?? []).map(sub => sub.created_at), emptyDayBuckets(days, timezone, now), timezone);
        const submissionTrend = toTrend(submissionCounts.buckets);
        const priorityBreakdown = {
            low: assignments?.filter(a => a.priority === 'low').length || 0,
            medium: assignments?.filter(a => a.priority === 'medium').length || 0,
            high: assignments?.filter(a => a.priority === 'high').length || 0,
            critical: assignments?.filter(a => a.priority === 'critical').length || 0,
        };
        const statusBreakdown = {
            not_started: assignments?.filter(a => a.status === 'not_started').length || 0,
            in_progress: assignments?.filter(a => a.status === 'in_progress').length || 0,
            submitted: assignments?.filter(a => a.status === 'submitted').length || 0,
            completed: assignments?.filter(a => a.status === 'completed').length || 0,
            overdue: overdueAssignments,
        };
        const validScores = submissions?.filter(s => s.validation_score !== null).map(s => s.validation_score!) || [];
        const avgValidationScore = validScores.length > 0
            ? validScores.reduce((a, b) => a + b, 0) / validScores.length
            : null;
        const completionRate = totalAssignments > 0
            ? Math.round((completedAssignments / totalAssignments) * 100)
            : 0;
        const weekFromNow = new Date(now);
        weekFromNow.setDate(weekFromNow.getDate() + 7);
        const upcomingDeadlines = assignments
            ?.filter(a => {
            if (!a.due_date)
                return false;
            const dueDate = new Date(a.due_date);
            return dueDate >= now && dueDate <= weekFromNow && a.status !== 'completed';
        })
            .length || 0;
        return NextResponse.json({
            summary: {
                totalAssignments,
                completedAssignments,
                inProgressAssignments,
                overdueAssignments,
                upcomingDeadlines,
                completionRate,
                totalStudyHours: context?.total_study_hours || 0,
                currentWeek: context?.current_week || 1,
                totalSubmissions: submissions?.length || 0,
                avgValidationScore,
                activeCourses: courses?.length || 0,
            },
            trends: {
                completions: completionTrend,
                submissions: submissionTrend,
            },
            breakdown: {
                priority: priorityBreakdown,
                status: statusBreakdown,
            },
        });
    }
    catch (error) {
        console.error('Stats GET error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
