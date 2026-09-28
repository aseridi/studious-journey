import { dayInZone, DEFAULT_TIMEZONE } from '@/lib/dates';
export interface TrendPoint {
    date: string;
    count: number;
}
export function emptyDayBuckets(days: number, timezone: string, now: Date = new Date()): Record<string, number> {
    const tz = timezone || DEFAULT_TIMEZONE;
    const buckets: Record<string, number> = {};
    const today = dayInZone(now, tz);
    const [y, m, d] = today.split('-').map(Number);
    for (let i = days - 1; i >= 0; i--) {
        const day = new Date(Date.UTC(y, m - 1, d - i));
        buckets[day.toISOString().slice(0, 10)] = 0;
    }
    return buckets;
}
export function countByDay(timestamps: (string | null | undefined)[], buckets: Record<string, number>, timezone: string): {
    buckets: Record<string, number>;
    counted: number;
    outside: number;
} {
    const tz = timezone || DEFAULT_TIMEZONE;
    const filled = { ...buckets };
    let counted = 0;
    let outside = 0;
    for (const ts of timestamps) {
        if (!ts)
            continue;
        const key = dayInZone(ts, tz);
        if (filled[key] === undefined) {
            outside++;
            continue;
        }
        filled[key]++;
        counted++;
    }
    return { buckets: filled, counted, outside };
}
export function toTrend(buckets: Record<string, number>): TrendPoint[] {
    return Object.entries(buckets)
        .map(([date, count]) => ({ date, count }))
        .sort((a, b) => a.date.localeCompare(b.date));
}
