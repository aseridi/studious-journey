import { atTimeInZone, dayInZone } from '@/lib/dates';
export interface BulkEvent {
    id: string;
    start_time: string;
    end_time?: string | null;
}
export interface BulkChange {
    id: string;
    start_time: string;
    end_time: string | null;
}
export function shiftEvents(events: BulkEvent[], minutes: number): BulkChange[] {
    const ms = minutes * 60000;
    return events.map(e => {
        const start = new Date(e.start_time);
        const end = e.end_time ? new Date(e.end_time) : null;
        return {
            id: e.id,
            start_time: new Date(start.getTime() + ms).toISOString(),
            end_time: end ? new Date(end.getTime() + ms).toISOString() : null,
        };
    });
}
export function setEventTimes(events: BulkEvent[], timezone: string, startTime: string, endTime?: string | null): BulkChange[] {
    return events.map(e => {
        const day = dayInZone(e.start_time, timezone);
        const start = atTimeInZone(day, timezone, startTime);
        let end: string | null = null;
        if (endTime) {
            end = atTimeInZone(day, timezone, endTime);
        }
        else if (e.end_time) {
            const originalMs = new Date(e.end_time).getTime() - new Date(e.start_time).getTime();
            if (originalMs > 0) {
                end = new Date(new Date(start).getTime() + originalMs).toISOString();
            }
        }
        return { id: e.id, start_time: start, end_time: end };
    });
}
export function normaliseClock(input: string): string | null {
    const m = input.trim().match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
    if (!m)
        return null;
    const h = Number(m[1]);
    const min = Number(m[2]);
    const sec = m[3] ? Number(m[3]) : 0;
    if (h > 23 || min > 59 || sec > 59)
        return null;
    return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}
