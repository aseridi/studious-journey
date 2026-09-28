import { z } from 'zod';
export const notificationTypes = [
    'assignment_due',
    'assignment_overdue',
    'study_reminder',
    'course_update',
    'submission_feedback',
    'system',
] as const;
export type NotificationType = (typeof notificationTypes)[number];
export const notificationTypeLabels: Record<NotificationType, string> = {
    assignment_due: 'Assignment Due',
    assignment_overdue: 'Assignment Overdue',
    study_reminder: 'Study Reminder',
    course_update: 'Course Update',
    submission_feedback: 'Submission Feedback',
    system: 'System',
};
export const notificationTypeColors: Record<NotificationType, string> = {
    assignment_due: '#3B82F6',
    assignment_overdue: '#EF4444',
    study_reminder: '#8B5CF6',
    course_update: '#10B981',
    submission_feedback: '#059669',
    system: '#6B7280',
};
export const notificationSchema = z.object({
    type: z.enum(notificationTypes),
    title: z.string().min(1).max(200),
    message: z.string().min(1).max(1000),
    link: z.string().optional(),
    metadata: z.record(z.unknown()).optional(),
});
export type NotificationInput = z.infer<typeof notificationSchema>;
