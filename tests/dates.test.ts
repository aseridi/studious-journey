import { describe, it, expect } from 'vitest';
import { endOfDayInZone, atTimeInZone, dayInZone, dateForSemesterWeek, isPlausibleAcademicDate, buildDateContext, semesterWindowFrom, DEFAULT_TIMEZONE, } from '@/lib/dates';
const NY = 'America/New_York';
const TOKYO = 'Asia/Tokyo';
const seeIn = (iso: string, tz: string) => new Date(iso).toLocaleString('en-US', { timeZone: tz, dateStyle: 'medium', timeStyle: 'short' });
describe('endOfDayInZone', () => {
    it('keeps a deadline on its own day in the student timezone', () => {
        const stored = endOfDayInZone('2026-01-22', NY);
        expect(seeIn(stored, NY)).toContain('Jan 22, 2026');
        expect(seeIn(stored, NY)).toContain('11:59');
    });
    it('does not depend on the server timezone', () => {
        const before = process.env.TZ;
        process.env.TZ = 'UTC';
        const fromUtcServer = endOfDayInZone('2026-01-22', NY);
        process.env.TZ = 'Australia/Sydney';
        const fromSydneyServer = endOfDayInZone('2026-01-22', NY);
        process.env.TZ = before;
        expect(fromUtcServer).toBe(fromSydneyServer);
    });
    it('handles a timezone ahead of UTC without shifting the day', () => {
        const stored = endOfDayInZone('2026-01-22', TOKYO);
        expect(seeIn(stored, TOKYO)).toContain('Jan 22, 2026');
    });
    it('respects daylight saving on both sides of the change', () => {
        expect(seeIn(endOfDayInZone('2026-01-15', NY), NY)).toContain('Jan 15, 2026');
        expect(seeIn(endOfDayInZone('2026-07-15', NY), NY)).toContain('Jul 15, 2026');
    });
    it('accepts a full timestamp and uses only the date part', () => {
        expect(endOfDayInZone('2026-01-22T14:30:00Z', NY)).toBe(endOfDayInZone('2026-01-22', NY));
    });
});
describe('atTimeInZone', () => {
    it('places an event at 9am local by default', () => {
        expect(seeIn(atTimeInZone('2026-03-04', NY), NY)).toContain('9:00 AM');
    });
    it('accepts an explicit time', () => {
        expect(seeIn(atTimeInZone('2026-03-04', NY, '14:30:00'), NY)).toContain('2:30 PM');
    });
});
describe('dayInZone', () => {
    it('reports the calendar day the student experiences', () => {
        expect(dayInZone('2026-01-22T03:00:00Z', NY)).toBe('2026-01-21');
        expect(dayInZone('2026-01-22T03:00:00Z', TOKYO)).toBe('2026-01-22');
    });
});
describe('dateForSemesterWeek', () => {
    it('resolves week 1 to the semester start week', () => {
        expect(dateForSemesterWeek(1, '2026-01-12')).toBe('2026-01-16');
    });
    it('advances seven days per week', () => {
        expect(dateForSemesterWeek(2, '2026-01-12')).toBe('2026-01-23');
        expect(dateForSemesterWeek(5, '2026-01-12')).toBe('2026-02-13');
    });
    it('rejects nonsense week numbers', () => {
        expect(dateForSemesterWeek(0, '2026-01-12')).toBeNull();
        expect(dateForSemesterWeek(99, '2026-01-12')).toBeNull();
    });
});
describe('isPlausibleAcademicDate', () => {
    const spring = { start: '2026-01-12', end: '2026-05-08', timezone: NY };
    it('accepts a date inside the semester', () => {
        expect(isPlausibleAcademicDate('2026-03-04', spring).plausible).toBe(true);
    });
    it('rejects the year the model used to invent', () => {
        const result = isPlausibleAcademicDate('2023-02-14', spring);
        expect(result.plausible).toBe(false);
        expect(result.reason).toContain('before the semester');
    });
    it('rejects a date after the semester ends', () => {
        expect(isPlausibleAcademicDate('2026-11-30', spring).plausible).toBe(false);
    });
    it('allows a fortnight of slack either side', () => {
        expect(isPlausibleAcademicDate('2026-01-05', spring).plausible).toBe(true);
        expect(isPlausibleAcademicDate('2026-05-15', spring).plausible).toBe(true);
    });
    it('falls back to a window around today when no semester is known', () => {
        const noWindow = { start: null, end: null, timezone: NY };
        const now = new Date('2026-03-01T12:00:00Z');
        expect(isPlausibleAcademicDate('2026-04-01', noWindow, now).plausible).toBe(true);
        expect(isPlausibleAcademicDate('2023-04-01', noWindow, now).plausible).toBe(false);
    });
    it('rejects an unparseable date instead of throwing', () => {
        expect(isPlausibleAcademicDate('next Tuesday', spring).plausible).toBe(false);
    });
});
describe('buildDateContext', () => {
    const now = new Date('2026-02-10T12:00:00Z');
    it('states today, the timezone and the semester window', () => {
        const ctx = buildDateContext({ start: '2026-01-12', end: '2026-05-08', timezone: NY }, now);
        expect(ctx).toContain('2026');
        expect(ctx).toContain(NY);
        expect(ctx).toContain('2026-01-12');
        expect(ctx).toContain('2026-05-08');
    });
    it('explains how to resolve week numbers', () => {
        const ctx = buildDateContext({ start: '2026-01-12', end: '2026-05-08', timezone: NY }, now);
        expect(ctx.toLowerCase()).toContain('week');
    });
    it('still forbids guessing when no semester is recorded', () => {
        const ctx = buildDateContext({ start: null, end: null, timezone: NY }, now);
        expect(ctx.toLowerCase()).toContain('more than a year');
    });
});
describe('semesterWindowFrom', () => {
    it('prefers course dates over the profile default', () => {
        const w = semesterWindowFrom({ start_date: '2026-01-12', end_date: '2026-05-08' }, { semester_start_date: '2025-09-01', timezone: NY });
        expect(w.start).toBe('2026-01-12');
        expect(w.timezone).toBe(NY);
    });
    it('falls back to the profile semester when the course has none', () => {
        const w = semesterWindowFrom({ start_date: null, end_date: null }, { semester_start_date: '2026-01-12', timezone: NY });
        expect(w.start).toBe('2026-01-12');
    });
    it('defaults the timezone when the profile has none', () => {
        expect(semesterWindowFrom(null, null).timezone).toBe(DEFAULT_TIMEZONE);
    });
});
