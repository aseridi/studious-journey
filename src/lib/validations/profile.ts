import { z } from 'zod';
export const timezones = [
    'America/New_York',
    'America/Chicago',
    'America/Denver',
    'America/Los_Angeles',
    'America/Anchorage',
    'Pacific/Honolulu',
    'Europe/London',
    'Europe/Paris',
    'Europe/Berlin',
    'Asia/Tokyo',
    'Asia/Shanghai',
    'Asia/Singapore',
    'Australia/Sydney',
    'UTC',
] as const;
export const learningStyles = [
    'visual',
    'auditory',
    'reading_writing',
    'kinesthetic',
] as const;
export type LearningStyle = (typeof learningStyles)[number];
export const learningStyleLabels: Record<LearningStyle, string> = {
    visual: 'Visual (diagrams, charts, videos)',
    auditory: 'Auditory (lectures, discussions)',
    reading_writing: 'Reading/Writing (notes, textbooks)',
    kinesthetic: 'Kinesthetic (hands-on, practice)',
};
export const explanationDepths = [
    'brief',
    'moderate',
    'detailed',
    'comprehensive',
] as const;
export type ExplanationDepth = (typeof explanationDepths)[number];
export const explanationDepthLabels: Record<ExplanationDepth, string> = {
    brief: 'Brief - Quick answers and summaries',
    moderate: 'Moderate - Balanced explanations',
    detailed: 'Detailed - In-depth with examples',
    comprehensive: 'Comprehensive - Full explanations with context',
};
export const profileUpdateSchema = z.object({
    fullName: z
        .string()
        .min(1, 'Name is required')
        .max(100, 'Name must be less than 100 characters'),
    timezone: z.string().default('America/New_York'),
    notificationEmail: z.string().email().optional().or(z.literal('')),
    notificationPreferences: z.object({
        emailEnabled: z.boolean().default(true),
        pushEnabled: z.boolean().default(true),
        reminderDaysBefore: z.number().min(0).max(14).default(3),
        dailyDigest: z.boolean().default(false),
    }).optional(),
});
export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;
export const semesterSetupSchema = z.object({
    semesterStartDate: z.string().refine((val) => {
        const date = new Date(val);
        return !isNaN(date.getTime());
    }, 'Please enter a valid date'),
    currentSemester: z.string().max(50).optional(),
});
export type SemesterSetupInput = z.infer<typeof semesterSetupSchema>;
export const studentContextUpdateSchema = z.object({
    learningStyle: z.enum(learningStyles).optional(),
    preferredExplanationDepth: z.enum(explanationDepths).default('moderate'),
    struggleAreas: z.array(z.string()).default([]),
    strengthAreas: z.array(z.string()).default([]),
    personalGoals: z.array(z.string()).optional(),
    instructorNotes: z.string().max(2000).optional(),
});
export type StudentContextUpdateInput = z.infer<typeof studentContextUpdateSchema>;
export function calculateCurrentWeek(semesterStartDate: string): number {
    const start = new Date(semesterStartDate);
    const now = new Date();
    const diffTime = now.getTime() - start.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    const week = Math.floor(diffDays / 7) + 1;
    return Math.max(1, week);
}
