import { z } from 'zod';
export const assignmentStatuses = [
    'pending',
    'in_progress',
    'completed',
    'overdue',
] as const;
export const assignmentPriorities = [
    'low',
    'medium',
    'high',
    'urgent',
] as const;
export type AssignmentStatus = (typeof assignmentStatuses)[number];
export type AssignmentPriority = (typeof assignmentPriorities)[number];
export const statusColors: Record<AssignmentStatus, string> = {
    pending: '#6B7280',
    in_progress: '#3B82F6',
    completed: '#10B981',
    overdue: '#EF4444',
};
export const priorityColors: Record<AssignmentPriority, string> = {
    low: '#6B7280',
    medium: '#F59E0B',
    high: '#F97316',
    urgent: '#EF4444',
};
export const assignmentSchema = z.object({
    title: z
        .string()
        .min(1, 'Title is required')
        .min(2, 'Title must be at least 2 characters')
        .max(200, 'Title must be less than 200 characters'),
    description: z
        .string()
        .max(4000, 'Description must be less than 4000 characters')
        .optional()
        .or(z.literal('')),
    courseId: z
        .string()
        .uuid('Please select a valid course')
        .min(1, 'Course is required'),
    dueDate: z.string().datetime().optional().or(z.literal('')),
    status: z.enum(assignmentStatuses).default('pending'),
    priority: z.enum(assignmentPriorities).default('medium'),
    estimatedMinutes: z
        .number()
        .min(0)
        .max(10080)
        .optional()
        .or(z.literal(0)),
    tags: z.array(z.string()).optional(),
    notes: z
        .string()
        .max(5000, 'Notes must be less than 5000 characters')
        .optional()
        .or(z.literal('')),
});
export type AssignmentInput = z.infer<typeof assignmentSchema>;
export const bulkAssignmentSchema = z.object({
    ids: z.array(z.string().uuid()).min(1, 'At least one assignment required'),
    action: z.enum(['complete', 'delete', 'archive']),
});
export type BulkAssignmentInput = z.infer<typeof bulkAssignmentSchema>;
