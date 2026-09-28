import { CalendarClock, AlertTriangle, BookOpen, FileEdit, CheckCircle2, Bell, ClipboardList, Presentation, FileText, Megaphone, Folder, type LucideIcon, } from 'lucide-react';
import type { NotificationType } from '@/lib/validations/notification';
import type { MaterialType } from '@/lib/validations/material';
export const notificationTypeIcon: Record<NotificationType, LucideIcon> = {
    assignment_due: CalendarClock,
    assignment_overdue: AlertTriangle,
    study_reminder: BookOpen,
    course_update: FileEdit,
    submission_feedback: CheckCircle2,
    system: Bell,
};
export const materialTypeIcon: Record<MaterialType, LucideIcon> = {
    syllabus: ClipboardList,
    lecture_notes: FileEdit,
    slides: Presentation,
    textbook: BookOpen,
    assignment_doc: FileText,
    announcement: Megaphone,
    other: Folder,
};
export function iconForNotification(type: string): LucideIcon {
    return notificationTypeIcon[type as NotificationType] ?? Bell;
}
export function iconForMaterial(type: string | null | undefined): LucideIcon {
    return materialTypeIcon[(type ?? 'other') as MaterialType] ?? Folder;
}
