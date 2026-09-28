import { z } from 'zod';
export const eventTypes = [
    'class',
    'study',
    'assignment',
    'exam',
    'meeting',
    'reminder',
    'other',
] as const;
export type EventType = (typeof eventTypes)[number];
export const eventColors: Record<EventType, string> = {
    class: '#3B82F6',
    study: '#10B981',
    assignment: '#F59E0B',
    exam: '#EF4444',
    meeting: '#8B5CF6',
    reminder: '#EC4899',
    other: '#6B7280',
};
export const calendarEventSchema = z.object({
    title: z
        .string()
        .min(1, 'Title is required')
        .min(2, 'Title must be at least 2 characters')
        .max(200, 'Title must be less than 200 characters'),
    description: z
        .string()
        .max(1000, 'Description must be less than 1000 characters')
        .optional()
        .or(z.literal('')),
    eventType: z.enum(eventTypes).default('other'),
    startDate: z.string().min(1, 'Start date is required'),
    startTime: z.string().optional().or(z.literal('')),
    endDate: z.string().optional().or(z.literal('')),
    endTime: z.string().optional().or(z.literal('')),
    isAllDay: z.boolean().default(false),
    courseId: z.string().uuid().optional().or(z.literal('')),
    assignmentId: z.string().uuid().optional().or(z.literal('')),
    location: z.string().max(200).optional().or(z.literal('')),
    recurrence: z
        .object({
        frequency: z.enum(['daily', 'weekly', 'monthly']).optional(),
        interval: z.number().min(1).max(12).optional(),
        endDate: z.string().optional(),
        daysOfWeek: z.array(z.string()).optional(),
    })
        .optional(),
    reminder: z
        .object({
        enabled: z.boolean().default(false),
        minutesBefore: z.number().min(0).max(10080).default(30),
    })
        .optional(),
});
export type CalendarEventInput = z.infer<typeof calendarEventSchema>;
