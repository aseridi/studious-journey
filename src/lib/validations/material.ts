import { z } from 'zod';
export const materialTypes = [
    'syllabus',
    'lecture_notes',
    'slides',
    'textbook',
    'assignment_doc',
    'announcement',
    'other',
] as const;
export type MaterialType = (typeof materialTypes)[number];
export const materialTypeLabels: Record<MaterialType, string> = {
    syllabus: 'Syllabus',
    lecture_notes: 'Lecture Notes',
    slides: 'Slides',
    textbook: 'Textbook',
    assignment_doc: 'Assignment Document',
    announcement: 'Announcement',
    other: 'Other',
};
export const materialSchema = z.object({
    title: z
        .string()
        .min(1, 'Title is required')
        .min(2, 'Title must be at least 2 characters')
        .max(200, 'Title must be less than 200 characters'),
    type: z.enum(materialTypes).default('other'),
    courseId: z
        .string()
        .uuid('Please select a valid course')
        .min(1, 'Course is required'),
    content: z
        .string()
        .max(100000, 'Content must be less than 100,000 characters')
        .optional()
        .or(z.literal('')),
    sourceUrl: z
        .string()
        .url('Please enter a valid URL')
        .optional()
        .or(z.literal('')),
    filePath: z.string().optional().or(z.literal('')),
    fileSize: z.number().optional(),
    mimeType: z.string().optional().or(z.literal('')),
});
export type MaterialInput = z.infer<typeof materialSchema>;
export const announcementParseSchema = z.object({
    content: z
        .string()
        .min(1, 'Content is required')
        .min(10, 'Content must be at least 10 characters'),
    courseId: z
        .string()
        .uuid('Please select a valid course')
        .min(1, 'Course is required'),
});
export type AnnouncementParseInput = z.infer<typeof announcementParseSchema>;
export const supportedFileTypes = {
    'application/pdf': ['.pdf'],
    'application/msword': ['.doc'],
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
    'application/vnd.ms-powerpoint': ['.ppt'],
    'application/vnd.openxmlformats-officedocument.presentationml.presentation': ['.pptx'],
    'text/plain': ['.txt'],
    'text/markdown': ['.md'],
    'image/png': ['.png'],
    'image/jpeg': ['.jpg', '.jpeg'],
};
export const maxFileSize = 10 * 1024 * 1024;
