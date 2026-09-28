import { fromZonedTime, toZonedTime, formatInTimeZone } from 'date-fns-tz';
import { addDays, differenceInDays, parseISO, isValid } from 'date-fns';
export const DEFAULT_TIMEZONE = 'America/New_York';
export interface SemesterWindow {
    start: string | null;
    end: string | null;
    timezone: string;
}
export function endOfDayInZone(dateOnly: string, timezone: string): string {
    const tz = timezone || DEFAULT_TIMEZONE;
    const day = dateOnly.slice(0, 10);
    return fromZonedTime(`${day}T23:59:59`, tz).toISOString();
}
export function atTimeInZone(dateOnly: string, timezone: string, time = '09:00:00'): string {
    const tz = timezone || DEFAULT_TIMEZONE;
    return fromZonedTime(`${dateOnly.slice(0, 10)}T${time}`, tz).toISOString();
}
export function dayInZone(instant: string | Date, timezone: string): string {
    return formatInTimeZone(instant, timezone || DEFAULT_TIMEZONE, 'yyyy-MM-dd');
}
export function dateForSemesterWeek(week: number, semesterStart: string): string | null {
    const start = parseISO(semesterStart);
    if (!isValid(start) || week < 1 || week > 30)
        return null;
    const monday = addDays(start, (week - 1) * 7);
    return formatInTimeZone(addDays(monday, 4), 'UTC', 'yyyy-MM-dd');
}
export function isPlausibleAcademicDate(dateOnly: string, window: SemesterWindow, now: Date = new Date()): {
    plausible: boolean;
    reason?: string;
} {
    const d = parseISO(dateOnly);
    if (!isValid(d))
        return { plausible: false, reason: 'unparseable date' };
    if (window.start && window.end) {
        const start = parseISO(window.start);
        const end = parseISO(window.end);
        if (isValid(start) && isValid(end)) {
            const slack = 14;
            if (differenceInDays(d, start) < -slack) {
                return { plausible: false, reason: `before the semester started (${window.start})` };
            }
            if (differenceInDays(d, end) > slack) {
                return { plausible: false, reason: `after the semester ended (${window.end})` };
            }
            return { plausible: true };
        }
    }
    const days = Math.abs(differenceInDays(d, now));
    if (days > 400) {
        return { plausible: false, reason: `${Math.round(days / 365)} year(s) from today` };
    }
    return { plausible: true };
}
export function buildDateContext(window: SemesterWindow, now: Date = new Date()): string {
    const tz = window.timezone || DEFAULT_TIMEZONE;
    const today = formatInTimeZone(now, tz, 'EEEE, d MMMM yyyy');
    const lines = [
        `Today is ${today}. The student's timezone is ${tz}.`,
    ];
    if (window.start && window.end) {
        lines.push(`This course runs from ${window.start} to ${window.end}. Every date you ` +
            `extract must fall inside that range.`, `Week 1 is the week beginning ${window.start}; week N begins ` +
            `7 x (N - 1) days after that. Resolve "week 2", "week 5" and similar ` +
            `against those dates, not against a calendar year you assume.`);
    }
    else if (window.start) {
        lines.push(`This course began on ${window.start}. Resolve relative references like ` +
            `"week 2" against that date.`);
    }
    else {
        lines.push(`No semester dates are recorded for this course. If the document gives ` +
            `no year, use the academic year containing today's date rather than ` +
            `guessing one.`);
    }
    lines.push(`Never output a date more than a year from today. If a date genuinely ` +
        `cannot be determined, omit the item rather than inventing one.`);
    return lines.join('\n');
}
export function semesterWindowFrom(course: {
    start_date?: string | null;
    end_date?: string | null;
} | null, profile: {
    semester_start_date?: string | null;
    timezone?: string | null;
} | null): SemesterWindow {
    return {
        start: course?.start_date ?? profile?.semester_start_date ?? null,
        end: course?.end_date ?? null,
        timezone: profile?.timezone ?? DEFAULT_TIMEZONE,
    };
}
export { toZonedTime };
