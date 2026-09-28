import { z } from 'zod';
export const submissionTypes = [
    'text',
    'file',
    'link',
    'code',
] as const;
export type SubmissionType = (typeof submissionTypes)[number];
export const submissionTypeLabels: Record<SubmissionType, string> = {
    text: 'Text/Notes',
    file: 'File Upload',
    link: 'URL Link',
    code: 'Code Snippet',
};
export const submissionSchema = z.object({
    assignmentId: z
        .string()
        .uuid('Please select a valid assignment'),
    content: z
        .string()
        .min(1, 'Content is required')
        .max(50000, 'Content must be less than 50,000 characters'),
    submissionType: z.enum(submissionTypes).default('text'),
    filePath: z.string().optional().or(z.literal('')),
    fileName: z.string().optional().or(z.literal('')),
});
export type SubmissionInput = z.infer<typeof submissionSchema>;
export const validationCriteria = {
    minLength: 50,
    hasStructure: /[.!?]\s|[\n]/,
    hasPunctuation: /[.,;:!?]/g,
    hasNumbers: /\d/,
};
export function calculateValidationScore(content: string): number {
    let score = 0;
    if (content.length >= 500)
        score += 30;
    else if (content.length >= 200)
        score += 20;
    else if (content.length >= 100)
        score += 10;
    else if (content.length >= 50)
        score += 5;
    const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 10);
    if (sentences.length >= 5)
        score += 30;
    else if (sentences.length >= 3)
        score += 20;
    else if (sentences.length >= 1)
        score += 10;
    const punctuationMatches = content.match(validationCriteria.hasPunctuation);
    if (punctuationMatches && punctuationMatches.length >= 10)
        score += 20;
    else if (punctuationMatches && punctuationMatches.length >= 5)
        score += 10;
    if (validationCriteria.hasNumbers.test(content))
        score += 10;
    if (content.includes('\n'))
        score += 10;
    return Math.min(score, 100) / 100;
}
