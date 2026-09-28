import { Resend } from 'resend';
import { SupabaseClient } from '@supabase/supabase-js';
import { Database, Assignment, Notification } from '@/types/database';
import { getNotificationMessage } from '@/lib/ai/prompts';
import { differenceInDays, addDays } from 'date-fns';
import { APP_URL } from '@/lib/config';
import { orReport, orThrow } from '@/lib/db/checked';
let resendClient: Resend | null = null;
function getResend(): Resend | null {
    if (!process.env.RESEND_API_KEY)
        return null;
    if (!resendClient)
        resendClient = new Resend(process.env.RESEND_API_KEY);
    return resendClient;
}
type Client = SupabaseClient<Database>;
export interface NotificationSchedule {
    daysBefore: number;
    escalationLevel: number;
    channel: 'email' | 'browser' | 'both';
}
const MAX_SEND_ATTEMPTS = 5;
const DEFAULT_SCHEDULE: NotificationSchedule[] = [
    { daysBefore: 14, escalationLevel: 1, channel: 'browser' },
    { daysBefore: 8, escalationLevel: 1, channel: 'both' },
    { daysBefore: 5, escalationLevel: 2, channel: 'both' },
    { daysBefore: 3, escalationLevel: 2, channel: 'both' },
    { daysBefore: 2, escalationLevel: 3, channel: 'both' },
    { daysBefore: 1, escalationLevel: 3, channel: 'both' },
    { daysBefore: 0, escalationLevel: 4, channel: 'both' },
];
export async function scheduleAssignmentNotifications(client: Client, assignment: Assignment, schedule: NotificationSchedule[] = DEFAULT_SCHEDULE): Promise<number> {
    if (!assignment.due_date)
        return 0;
    const dueDate = new Date(assignment.due_date);
    const now = new Date();
    const rows: Array<Record<string, unknown>> = [];
    for (const item of schedule) {
        const notifyDate = addDays(dueDate, -item.daysBefore);
        if (notifyDate <= now)
            continue;
        const daysUntilDue = item.daysBefore;
        const { title, message } = getNotificationMessage(assignment, daysUntilDue, item.escalationLevel);
        rows.push({
            user_id: assignment.user_id,
            assignment_id: assignment.id,
            title,
            message,
            notification_type: daysUntilDue <= 1 ? 'deadline_approaching' : 'reminder',
            channel: item.channel,
            scheduled_for: notifyDate.toISOString(),
            escalation_level: item.escalationLevel,
            days_until_due: daysUntilDue,
            link: `/assignments/${assignment.id}/submit`
        });
    }
    if (rows.length === 0)
        return 0;
    const { error } = await client.from('notifications').insert(rows as never);
    if (error) {
        console.error(`[notifications] could not schedule for ${assignment.id}:`, error.message);
        return 0;
    }
    return rows.length;
}
export async function cancelAssignmentNotifications(client: Client, assignmentId: string): Promise<void> {
    await orThrow(client
        .from('notifications')
        .delete()
        .eq('assignment_id', assignmentId)
        .eq('is_sent', false), `cancelling reminders for assignment ${assignmentId}`);
}
export async function rescheduleNotifications(client: Client, assignment: Assignment): Promise<void> {
    await cancelAssignmentNotifications(client, assignment.id);
    if (assignment.status !== 'completed' &&
        assignment.status !== 'submitted' &&
        assignment.notification_active) {
        await scheduleAssignmentNotifications(client, assignment);
    }
}
export interface NotificationResult {
    id: string;
    success: boolean;
    channel: string;
    error?: string;
}
export async function processPendingNotifications(client: Client): Promise<NotificationResult[]> {
    const results: NotificationResult[] = [];
    const { data: notifications, error } = await client
        .from('notifications')
        .select(`
      *,
      assignments(
        id,
        title,
        status,
        work_validated,
        notification_active
      ),
      profiles:user_id(
        email,
        notification_email,
        notification_preferences
      )
    `)
        .eq('is_sent', false)
        .lte('scheduled_for', new Date().toISOString())
        .lt('send_attempts', MAX_SEND_ATTEMPTS)
        .limit(100);
    if (error) {
        console.error('Failed to fetch pending notifications:', error);
        throw error;
    }
    for (const notification of notifications || []) {
        const assignment = (notification as any).assignments;
        if (assignment &&
            (!assignment.notification_active ||
                assignment.work_validated ||
                assignment.status === 'completed' ||
                assignment.status === 'submitted')) {
            const retire: string[] = [];
            await orReport(client
                .from('notifications')
                .update({ is_sent: true, sent_at: new Date().toISOString() })
                .eq('id', notification.id), `retiring reminder ${notification.id} for completed work`, retire);
            results.push({
                id: notification.id,
                success: retire.length === 0,
                channel: notification.channel,
                ...(retire.length > 0 ? { error: retire[0] } : {}),
            });
            continue;
        }
        const profile = (notification as any).profiles;
        const prefs = profile?.notification_preferences as any;
        if (prefs && isInQuietHours(prefs.quiet_hours_start, prefs.quiet_hours_end)) {
            continue;
        }
        const recipient = profile?.notification_email || profile?.email;
        let delivered = false;
        let failure: string | undefined;
        try {
            if (notification.channel === 'email' || notification.channel === 'both') {
                if (!recipient) {
                    failure = 'no email address on the profile';
                }
                else {
                    const emailResult = await sendEmailNotification(recipient, notification.title, notification.message);
                    delivered = emailResult.success;
                    failure = emailResult.error;
                }
                results.push({
                    id: notification.id,
                    success: delivered,
                    channel: 'email',
                    error: failure
                });
            }
            if (notification.channel === 'browser') {
                results.push({
                    id: notification.id,
                    success: false,
                    channel: 'browser',
                    error: 'no push transport configured; visible in-app only'
                });
                delivered = true;
            }
        }
        catch (error) {
            failure = error instanceof Error ? error.message : String(error);
            console.error(`[notifications] ${notification.id} failed:`, failure);
            results.push({
                id: notification.id,
                success: false,
                channel: notification.channel,
                error: failure
            });
        }
        const attempts = ((notification as any).send_attempts ?? 0) + 1;
        const bookkeeping: string[] = [];
        if (delivered) {
            await orReport(client
                .from('notifications')
                .update({
                is_sent: true,
                sent_at: new Date().toISOString(),
                send_attempts: attempts,
                last_attempt_at: new Date().toISOString(),
                last_error: null
            })
                .eq('id', notification.id), `recording delivery of ${notification.id}`, bookkeeping);
        }
        else {
            const exhausted = attempts >= MAX_SEND_ATTEMPTS;
            await orReport(client
                .from('notifications')
                .update({
                send_attempts: attempts,
                last_attempt_at: new Date().toISOString(),
                last_error: failure ?? 'delivery failed',
                ...(exhausted ? { is_sent: true, sent_at: new Date().toISOString() } : {})
            })
                .eq('id', notification.id), `recording failed delivery of ${notification.id}`, bookkeeping);
            if (exhausted) {
                console.error(`[notifications] ${notification.id} giving up after ${attempts} attempts: ${failure}`);
            }
        }
    }
    return results;
}
async function sendEmailNotification(to: string, subject: string, message: string): Promise<{
    success: boolean;
    error?: string;
}> {
    try {
        const resend = getResend();
        if (!resend) {
            return { success: false, error: 'RESEND_API_KEY is not set' };
        }
        const from = process.env.EMAIL_FROM || 'StudyBuddy <onboarding@resend.dev>';
        if (!process.env.EMAIL_FROM) {
            console.warn('[notifications] EMAIL_FROM is not set, falling back to onboarding@resend.dev. ' +
                'That address only delivers to the email on your Resend account. Verify a ' +
                'domain and set EMAIL_FROM to send to anyone else.');
        }
        const result = await resend.emails.send({
            from,
            to,
            subject,
            html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #3B82F6;">StudyBuddy</h2>
          <p style="font-size: 16px; color: #374151;">${message}</p>
          <hr style="border: none; border-top: 1px solid #E5E7EB; margin: 20px 0;" />
          <p style="font-size: 14px; color: #6B7280;">
            To silence these reminders, submit your work on StudyBuddy.
          </p>
          <a href="${APP_URL}/assignments"
             style="display: inline-block; background: #3B82F6; color: white;
                    padding: 12px 24px; text-decoration: none; border-radius: 6px;
                    margin-top: 10px;">
            View Assignment
          </a>
        </div>
      `
        });
        if (result?.error) {
            const detail = result.error.message || String(result.error);
            console.error('[notifications] Resend rejected the send:', detail);
            return { success: false, error: detail };
        }
        return { success: true };
    }
    catch (error) {
        const detail = error instanceof Error ? error.message : String(error);
        console.error('[notifications] send threw:', detail);
        return { success: false, error: detail };
    }
}
function isInQuietHours(start: string, end: string): boolean {
    if (!start || !end)
        return false;
    const now = new Date();
    const currentTime = now.getHours() * 60 + now.getMinutes();
    const [startHour, startMin] = start.split(':').map(Number);
    const [endHour, endMin] = end.split(':').map(Number);
    const startTime = startHour * 60 + startMin;
    const endTime = endHour * 60 + endMin;
    if (startTime < endTime) {
        return currentTime >= startTime && currentTime < endTime;
    }
    else {
        return currentTime >= startTime || currentTime < endTime;
    }
}
export async function getNotificationStats(client: Client, userId: string): Promise<{
    pending: number;
    sentToday: number;
    unread: number;
}> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const [pendingRes, sentTodayRes, unreadRes] = await Promise.all([
        client
            .from('notifications')
            .select('id', { count: 'exact', head: true })
            .eq('user_id', userId)
            .eq('is_sent', false),
        client
            .from('notifications')
            .select('id', { count: 'exact', head: true })
            .eq('user_id', userId)
            .eq('is_sent', true)
            .gte('sent_at', today.toISOString()),
        client
            .from('notifications')
            .select('id', { count: 'exact', head: true })
            .eq('user_id', userId)
            .eq('is_sent', true)
            .eq('is_read', false)
    ]);
    return {
        pending: pendingRes.count || 0,
        sentToday: sentTodayRes.count || 0,
        unread: unreadRes.count || 0
    };
}
export async function backfillMissingNotifications(client: Client, limit = 50): Promise<{
    assignments: number;
    scheduled: number;
}> {
    const now = new Date().toISOString();
    const { data: candidates, error } = await client
        .from('assignments')
        .select('*')
        .gt('due_date', now)
        .eq('notification_active', true)
        .not('status', 'in', '("completed","submitted")')
        .limit(limit);
    if (error) {
        console.error('[notifications] backfill query failed:', error.message);
        return { assignments: 0, scheduled: 0 };
    }
    let assignments = 0;
    let scheduled = 0;
    for (const assignment of candidates ?? []) {
        const { count } = await client
            .from('notifications')
            .select('id', { count: 'exact', head: true })
            .eq('assignment_id', (assignment as {
            id: string;
        }).id)
            .eq('is_sent', false);
        if ((count ?? 0) > 0)
            continue;
        const n = await scheduleAssignmentNotifications(client, assignment as Assignment);
        if (n > 0) {
            assignments += 1;
            scheduled += n;
        }
    }
    if (assignments > 0) {
        console.log(`[notifications] backfilled ${scheduled} reminders across ${assignments} assignment(s)`);
    }
    return { assignments, scheduled };
}
