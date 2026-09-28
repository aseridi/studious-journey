import { NextRequest, NextResponse } from 'next/server';
import type { NotificationInsert } from '@/types/database';
import { createClient } from '@/lib/supabase/server';
export async function POST(request: NextRequest) {
    try {
        const supabase = await createClient();
        const { data: { user }, error: authError, } = await supabase.auth.getUser();
        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        const now = new Date();
        const tomorrow = new Date(now);
        tomorrow.setDate(tomorrow.getDate() + 1);
        const threeDaysFromNow = new Date(now);
        threeDaysFromNow.setDate(threeDaysFromNow.getDate() + 3);
        const notificationsToCreate: NotificationInsert[] = [];
        const { data: dueTomorrow } = await supabase
            .from('assignments')
            .select('id, title, due_date, course:courses(name)')
            .eq('user_id', user.id)
            .gte('due_date', tomorrow.toISOString().split('T')[0])
            .lt('due_date', new Date(tomorrow.getTime() + 24 * 60 * 60 * 1000).toISOString().split('T')[0])
            .not('status', 'eq', 'completed');
        if (dueTomorrow && dueTomorrow.length > 0) {
            for (const assignment of dueTomorrow) {
                const { data: existing } = await supabase
                    .from('notifications')
                    .select('id')
                    .eq('user_id', user.id)
                    .eq('notification_type', 'assignment_due')
                    .eq('assignment_id', assignment.id)
                    .gte('created_at', new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString())
                    .single();
                if (!existing) {
                    const courseName = (assignment.course as {
                        name: string;
                    })?.name || 'Unknown Course';
                    notificationsToCreate.push({
                        user_id: user.id,
                        notification_type: 'assignment_due',
                        title: 'Assignment Due Tomorrow',
                        message: `"${assignment.title}" for ${courseName} is due tomorrow!`,
                        link: `/assignments/${assignment.id}`,
                        assignment_id: assignment.id,
                        channel: 'both',
                        scheduled_for: now.toISOString(),
                    });
                }
            }
        }
        const { data: overdue } = await supabase
            .from('assignments')
            .select('id, title, due_date, course:courses(name)')
            .eq('user_id', user.id)
            .lt('due_date', now.toISOString())
            .not('status', 'in', '(completed,submitted)');
        if (overdue && overdue.length > 0) {
            for (const assignment of overdue) {
                const { data: existing } = await supabase
                    .from('notifications')
                    .select('id')
                    .eq('user_id', user.id)
                    .eq('notification_type', 'assignment_overdue')
                    .eq('assignment_id', assignment.id)
                    .gte('created_at', new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString())
                    .single();
                if (!existing) {
                    const courseName = (assignment.course as {
                        name: string;
                    })?.name || 'Unknown Course';
                    notificationsToCreate.push({
                        user_id: user.id,
                        notification_type: 'assignment_overdue',
                        title: 'Assignment Overdue',
                        message: `"${assignment.title}" for ${courseName} is past due!`,
                        link: `/assignments/${assignment.id}`,
                        assignment_id: assignment.id,
                        channel: 'both',
                        scheduled_for: now.toISOString(),
                    });
                }
            }
        }
        const { data: dueInThreeDays } = await supabase
            .from('assignments')
            .select('id, title, due_date, course:courses(name)')
            .eq('user_id', user.id)
            .gte('due_date', threeDaysFromNow.toISOString().split('T')[0])
            .lt('due_date', new Date(threeDaysFromNow.getTime() + 24 * 60 * 60 * 1000).toISOString().split('T')[0])
            .not('status', 'eq', 'completed');
        if (dueInThreeDays && dueInThreeDays.length > 0) {
            for (const assignment of dueInThreeDays) {
                const { data: existing } = await supabase
                    .from('notifications')
                    .select('id')
                    .eq('user_id', user.id)
                    .eq('notification_type', 'study_reminder')
                    .eq('assignment_id', assignment.id)
                    .gte('created_at', new Date(now.getTime() - 48 * 60 * 60 * 1000).toISOString())
                    .single();
                if (!existing) {
                    const courseName = (assignment.course as {
                        name: string;
                    })?.name || 'Unknown Course';
                    notificationsToCreate.push({
                        user_id: user.id,
                        notification_type: 'study_reminder',
                        title: 'Study Reminder',
                        message: `"${assignment.title}" for ${courseName} is due in 3 days. Start working on it!`,
                        link: `/assignments/${assignment.id}`,
                        assignment_id: assignment.id,
                        channel: 'both',
                        scheduled_for: now.toISOString(),
                    });
                }
            }
        }
        if (notificationsToCreate.length > 0) {
            const { error } = await supabase
                .from('notifications')
                .insert(notificationsToCreate);
            if (error) {
                console.error('Error creating notifications:', error);
                return NextResponse.json({ error: 'Failed to create notifications' }, { status: 500 });
            }
        }
        return NextResponse.json({
            success: true,
            created: notificationsToCreate.length,
            notifications: notificationsToCreate.map(n => ({ type: n.notification_type, title: n.title })),
        });
    }
    catch (error) {
        console.error('Generate notifications error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
