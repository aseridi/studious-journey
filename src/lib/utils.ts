import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}
export function formatDate(date: string | Date, options?: Intl.DateTimeFormatOptions) {
    return new Date(date).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        ...options
    });
}
export function formatRelativeTime(date: string | Date): string {
    const now = new Date();
    const target = new Date(date);
    const diffMs = target.getTime() - now.getTime();
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    if (diffDays < 0) {
        return `${Math.abs(diffDays)} days ago`;
    }
    else if (diffDays === 0) {
        return 'Today';
    }
    else if (diffDays === 1) {
        return 'Tomorrow';
    }
    else if (diffDays <= 7) {
        return `In ${diffDays} days`;
    }
    else {
        return formatDate(date);
    }
}
export function getStatusColor(status: string): string {
    const colors: Record<string, string> = {
        not_started: 'bg-gray-100 text-gray-800',
        in_progress: 'bg-blue-100 text-blue-800',
        submitted: 'bg-green-100 text-green-800',
        completed: 'bg-green-100 text-green-800',
        overdue: 'bg-red-100 text-red-800'
    };
    return colors[status] || colors.not_started;
}
export function getPriorityColor(priority: string): string {
    const colors: Record<string, string> = {
        low: 'bg-gray-100 text-gray-600',
        medium: 'bg-yellow-100 text-yellow-800',
        high: 'bg-orange-100 text-orange-800',
        critical: 'bg-red-100 text-red-800'
    };
    return colors[priority] || colors.medium;
}
export function formatFileSize(bytes: number): string {
    if (bytes === 0)
        return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}
export const DEFAULT_COURSE_COLOR = '#3B82F6';
export function courseColor(color: string | null | undefined): string {
    return color || DEFAULT_COURSE_COLOR;
}
