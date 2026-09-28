import { z } from 'zod';
export const courseSchema = z.object({
    name: z
        .string()
        .min(1, 'Course name is required')
        .min(2, 'Course name must be at least 2 characters')
        .max(100, 'Course name must be less than 100 characters'),
    code: z
        .string()
        .max(20, 'Course code must be less than 20 characters')
        .optional()
        .or(z.literal('')),
    professor: z
        .string()
        .max(100, 'Professor name must be less than 100 characters')
        .optional()
        .or(z.literal('')),
    description: z
        .string()
        .max(500, 'Description must be less than 500 characters')
        .optional()
        .or(z.literal('')),
    color: z
        .string()
        .regex(/^#[0-9A-Fa-f]{6}$/, 'Please select a valid color')
        .default('#3B82F6'),
    startDate: z
        .string()
        .optional()
        .or(z.literal('')),
    endDate: z
        .string()
        .optional()
        .or(z.literal('')),
    schedule: z
        .object({
        days: z.array(z.string()).optional(),
        time: z.string().optional(),
    })
        .optional(),
});
export type CourseInput = z.infer<typeof courseSchema>;
export const COURSE_COLORS = [
    { name: 'Blue', value: '#3B82F6' },
    { name: 'Green', value: '#10B981' },
    { name: 'Purple', value: '#8B5CF6' },
    { name: 'Pink', value: '#EC4899' },
    { name: 'Orange', value: '#F97316' },
    { name: 'Teal', value: '#14B8A6' },
    { name: 'Red', value: '#EF4444' },
    { name: 'Indigo', value: '#6366F1' },
    { name: 'Yellow', value: '#EAB308' },
    { name: 'Cyan', value: '#06B6D4' },
];
export const DAYS_OF_WEEK = [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
    'Sunday',
];
