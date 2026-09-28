export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export interface TimeOfDay {
    hour: number;
    minute: number;
}
export interface MeetingPattern {
    days: Weekday[];
    start: TimeOfDay | null;
    end: TimeOfDay | null;
}
const DAY_WORDS: Record<string, Weekday> = {
    sun: 0, sunday: 0,
    mon: 1, monday: 1, m: 1,
    tue: 2, tues: 2, tuesday: 2, t: 2,
    wed: 3, weds: 3, wednesday: 3, w: 3,
    thu: 4, thur: 4, thurs: 4, thursday: 4, th: 4, r: 4,
    fri: 5, friday: 5, f: 5,
    sat: 6, saturday: 6, s: 6,
};
export function parseWeekdays(input: string | string[] | null | undefined): Weekday[] {
    if (!input)
        return [];
    const found: Weekday[] = [];
    const push = (d: Weekday) => {
        if (!found.includes(d))
            found.push(d);
    };
    const parts = Array.isArray(input)
        ? input
        : input.split(/[\s,/&+]+|and/i).filter(Boolean);
    for (const raw of parts) {
        const word = raw.trim().toLowerCase().replace(/[^a-z]/g, '');
        if (!word)
            continue;
        if (word in DAY_WORDS) {
            push(DAY_WORDS[word]);
            continue;
        }
        let i = 0;
        let consumedAll = true;
        while (i < word.length) {
            const two = word.slice(i, i + 2);
            if (two === 'th' || two === 'su' || two === 'tu' || two === 'we' || two === 'sa' || two === 'mo' || two === 'fr') {
                const key = two === 'tu' ? 'tue' : two === 'we' ? 'wed' : two === 'mo' ? 'mon'
                    : two === 'fr' ? 'fri' : two === 'sa' ? 'sat' : two === 'su' ? 'sun' : 'th';
                push(DAY_WORDS[key]);
                i += 2;
                continue;
            }
            const one = word[i];
            if (one in DAY_WORDS) {
                push(DAY_WORDS[one]);
                i += 1;
                continue;
            }
            consumedAll = false;
            break;
        }
        if (!consumedAll) {
            continue;
        }
    }
    return found.sort((a, b) => a - b);
}
export function parseTimeOfDay(input: string | null | undefined): TimeOfDay | null {
    if (!input)
        return null;
    const text = input.trim().toLowerCase();
    const m = text.match(/^(\d{1,2})\s*[:.]?\s*(\d{2})?\s*(am|pm|a\.m\.|p\.m\.)?$/);
    if (!m)
        return null;
    let hour = parseInt(m[1], 10);
    const minute = m[2] ? parseInt(m[2], 10) : 0;
    const meridiem = m[3]?.replace(/\./g, '');
    if (Number.isNaN(hour) || Number.isNaN(minute))
        return null;
    if (minute > 59)
        return null;
    if (meridiem === 'pm' && hour < 12)
        hour += 12;
    if (meridiem === 'am' && hour === 12)
        hour = 0;
    if (hour > 23)
        return null;
    return { hour, minute };
}
export function parseTimeRange(input: string | null | undefined): {
    start: TimeOfDay | null;
    end: TimeOfDay | null;
} {
    if (!input)
        return { start: null, end: null };
    const parts = input.split(/\s*(?:-|–|—|to|until)\s*/i).filter(Boolean);
    if (parts.length === 0)
        return { start: null, end: null };
    if (parts.length === 1)
        return { start: parseTimeOfDay(parts[0]), end: null };
    const [rawStart, rawEnd] = parts;
    const endHasMeridiem = /am|pm/i.test(rawEnd);
    const startHasMeridiem = /am|pm/i.test(rawStart);
    let start = parseTimeOfDay(rawStart);
    let end = parseTimeOfDay(rawEnd);
    const asMinutes = (t: TimeOfDay) => t.hour * 60 + t.minute;
    if (end && start && endHasMeridiem && !startHasMeridiem && start.hour < 12) {
        const promoted = { hour: start.hour + 12, minute: start.minute };
        if (asMinutes(promoted) < asMinutes(end))
            start = promoted;
    }
    if (start && end &&
        !startHasMeridiem && !endHasMeridiem &&
        start.hour >= 1 && start.hour <= 6 &&
        end.hour < 12) {
        start = { hour: start.hour + 12, minute: start.minute };
        end = { hour: end.hour + 12, minute: end.minute };
    }
    if (start && end && !endHasMeridiem) {
        if (asMinutes(end) <= asMinutes(start) && end.hour < 12) {
            end = { hour: end.hour + 12, minute: end.minute };
        }
    }
    return { start, end };
}
export function meetingPatternFrom(days: string | string[] | null | undefined, timeRange: string | null | undefined): MeetingPattern {
    const { start, end } = parseTimeRange(timeRange);
    return { days: parseWeekdays(days), start, end };
}
export function toClockString(t: TimeOfDay): string {
    return `${String(t.hour).padStart(2, '0')}:${String(t.minute).padStart(2, '0')}:00`;
}
export function meetingDatesInWeek(weekOf: string, days: Weekday[]): string[] {
    const day = weekOf.slice(0, 10);
    const anchor = new Date(`${day}T00:00:00Z`);
    if (Number.isNaN(anchor.getTime()))
        return [];
    if (days.length === 0)
        return [day];
    const sunday = new Date(anchor);
    sunday.setUTCDate(sunday.getUTCDate() - sunday.getUTCDay());
    return days.map(d => {
        const date = new Date(sunday);
        date.setUTCDate(date.getUTCDate() + d);
        return date.toISOString().slice(0, 10);
    });
}
export function distributeAcrossMeetingDays<T>(itemsInWeek: T[], dates: string[]): {
    item: T;
    date: string;
}[] {
    if (dates.length === 0 || itemsInWeek.length === 0)
        return [];
    if (itemsInWeek.length === dates.length) {
        return itemsInWeek.map((item, i) => ({ item, date: dates[i] }));
    }
    return itemsInWeek.flatMap(item => dates.map(date => ({ item, date })));
}
