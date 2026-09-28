export interface CalendarDay {
    date: Date;
    isCurrentMonth: boolean;
    isToday: boolean;
    isSelected: boolean;
    events: CalendarEvent[];
}
export interface CalendarEvent {
    id: string;
    title: string;
    description?: string;
    start_time: string;
    end_time?: string;
    event_type: string;
    is_all_day: boolean;
    course_id?: string;
    course?: {
        id: string;
        name: string;
        color: string;
        code?: string;
    };
    is_assignment?: boolean;
    status?: string;
    priority?: string;
    location?: string;
}
export type ViewMode = 'month' | 'week' | 'day';
export function startOfWeek(date: Date): Date {
    const d = new Date(date);
    const day = d.getDay();
    d.setDate(d.getDate() - day);
    d.setHours(0, 0, 0, 0);
    return d;
}
export function endOfWeek(date: Date): Date {
    const d = new Date(date);
    const day = d.getDay();
    d.setDate(d.getDate() + (6 - day));
    d.setHours(23, 59, 59, 999);
    return d;
}
export function startOfMonth(date: Date): Date {
    const d = new Date(date);
    d.setDate(1);
    d.setHours(0, 0, 0, 0);
    return d;
}
export function endOfMonth(date: Date): Date {
    const d = new Date(date);
    d.setMonth(d.getMonth() + 1);
    d.setDate(0);
    d.setHours(23, 59, 59, 999);
    return d;
}
export function getMonthDays(date: Date, events: CalendarEvent[], selectedDate?: Date): CalendarDay[] {
    const days: CalendarDay[] = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const monthStart = startOfMonth(date);
    const monthEnd = endOfMonth(date);
    const calendarStart = startOfWeek(monthStart);
    const calendarEnd = endOfWeek(monthEnd);
    const current = new Date(calendarStart);
    while (current <= calendarEnd) {
        const dayDate = new Date(current);
        const dateStr = formatDateKey(dayDate);
        days.push({
            date: dayDate,
            isCurrentMonth: current.getMonth() === date.getMonth(),
            isToday: current.getTime() === today.getTime(),
            isSelected: selectedDate
                ? formatDateKey(selectedDate) === dateStr
                : false,
            events: events.filter((event) => {
                const eventDate = formatDateKey(new Date(event.start_time));
                return eventDate === dateStr;
            }),
        });
        current.setDate(current.getDate() + 1);
    }
    return days;
}
export function getWeekDays(date: Date, events: CalendarEvent[], selectedDate?: Date): CalendarDay[] {
    const days: CalendarDay[] = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const weekStart = startOfWeek(date);
    const current = new Date(weekStart);
    for (let i = 0; i < 7; i++) {
        const dayDate = new Date(current);
        const dateStr = formatDateKey(dayDate);
        days.push({
            date: dayDate,
            isCurrentMonth: current.getMonth() === date.getMonth(),
            isToday: current.getTime() === today.getTime(),
            isSelected: selectedDate
                ? formatDateKey(selectedDate) === dateStr
                : false,
            events: events.filter((event) => {
                const eventDate = formatDateKey(new Date(event.start_time));
                return eventDate === dateStr;
            }),
        });
        current.setDate(current.getDate() + 1);
    }
    return days;
}
export function getDayHours(): string[] {
    const hours: string[] = [];
    for (let i = 0; i < 24; i++) {
        hours.push(`${i.toString().padStart(2, '0')}:00`);
    }
    return hours;
}
export function formatDateKey(date: Date): string {
    return date.toISOString().split('T')[0];
}
export function formatDisplayDate(date: Date, format: 'full' | 'short' | 'month' = 'full'): string {
    const options: Intl.DateTimeFormatOptions = {};
    switch (format) {
        case 'full':
            options.weekday = 'long';
            options.month = 'long';
            options.day = 'numeric';
            options.year = 'numeric';
            break;
        case 'short':
            options.month = 'short';
            options.day = 'numeric';
            break;
        case 'month':
            options.month = 'long';
            options.year = 'numeric';
            break;
    }
    return date.toLocaleDateString('en-US', options);
}
export function formatTime(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
    });
}
export function navigateDate(date: Date, direction: 'prev' | 'next', viewMode: ViewMode): Date {
    const d = new Date(date);
    switch (viewMode) {
        case 'month':
            d.setMonth(d.getMonth() + (direction === 'next' ? 1 : -1));
            break;
        case 'week':
            d.setDate(d.getDate() + (direction === 'next' ? 7 : -7));
            break;
        case 'day':
            d.setDate(d.getDate() + (direction === 'next' ? 1 : -1));
            break;
    }
    return d;
}
export function getDateRange(date: Date, viewMode: ViewMode): {
    start: string;
    end: string;
} {
    let start: Date;
    let end: Date;
    switch (viewMode) {
        case 'month':
            start = startOfWeek(startOfMonth(date));
            end = endOfWeek(endOfMonth(date));
            break;
        case 'week':
            start = startOfWeek(date);
            end = endOfWeek(date);
            break;
        case 'day':
            start = new Date(date);
            start.setHours(0, 0, 0, 0);
            end = new Date(date);
            end.setHours(23, 59, 59, 999);
            break;
    }
    return {
        start: start.toISOString(),
        end: end.toISOString(),
    };
}
export function getEventPosition(event: CalendarEvent): {
    top: number;
    height: number;
} {
    const startDate = new Date(event.start_time);
    const endDate = event.end_time ? new Date(event.end_time) : new Date(startDate.getTime() + 60 * 60 * 1000);
    const startMinutes = startDate.getHours() * 60 + startDate.getMinutes();
    const endMinutes = endDate.getHours() * 60 + endDate.getMinutes();
    const duration = Math.max(endMinutes - startMinutes, 30);
    const hourHeight = 60;
    const top = (startMinutes / 60) * hourHeight;
    const height = (duration / 60) * hourHeight;
    return { top, height };
}
export function eventsOverlap(event1: CalendarEvent, event2: CalendarEvent): boolean {
    const start1 = new Date(event1.start_time).getTime();
    const end1 = event1.end_time
        ? new Date(event1.end_time).getTime()
        : start1 + 60 * 60 * 1000;
    const start2 = new Date(event2.start_time).getTime();
    const end2 = event2.end_time
        ? new Date(event2.end_time).getTime()
        : start2 + 60 * 60 * 1000;
    return start1 < end2 && start2 < end1;
}
export function getEventColor(event: CalendarEvent): string {
    if (event.course?.color) {
        return event.course.color;
    }
    const typeColors: Record<string, string> = {
        class: '#3B82F6',
        study: '#10B981',
        assignment: '#F59E0B',
        exam: '#EF4444',
        meeting: '#8B5CF6',
        reminder: '#EC4899',
        other: '#6B7280',
    };
    return typeColors[event.event_type] || typeColors.other;
}
