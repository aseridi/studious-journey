import { describe, it, expect } from 'vitest';
import { parseWeekdays, parseTimeOfDay, parseTimeRange, meetingDatesInWeek, meetingPatternFrom, toClockString, distributeAcrossMeetingDays, } from '@/lib/meeting-pattern';
describe('parseWeekdays', () => {
    it('reads the spelled-out form', () => {
        expect(parseWeekdays('Tuesday/Thursday')).toEqual([2, 4]);
        expect(parseWeekdays('Mon, Wed, Fri')).toEqual([1, 3, 5]);
        expect(parseWeekdays('Monday and Wednesday')).toEqual([1, 3]);
    });
    it('reads the compact registrar codes', () => {
        expect(parseWeekdays('TTh')).toEqual([2, 4]);
        expect(parseWeekdays('MWF')).toEqual([1, 3, 5]);
        expect(parseWeekdays('TR')).toEqual([2, 4]);
        expect(parseWeekdays('MW')).toEqual([1, 3]);
    });
    it('accepts an array, which is how the extractor returns it', () => {
        expect(parseWeekdays(['Tue', 'Thu'])).toEqual([2, 4]);
    });
    it('does not repeat a day listed twice', () => {
        expect(parseWeekdays('Tuesday, Tue, T')).toEqual([2]);
    });
    it('returns nothing rather than inventing a day', () => {
        expect(parseWeekdays('by appointment')).toEqual([]);
        expect(parseWeekdays(null)).toEqual([]);
        expect(parseWeekdays('')).toEqual([]);
    });
});
describe('parseTimeOfDay', () => {
    it('reads 24-hour and 12-hour forms', () => {
        expect(parseTimeOfDay('13:20')).toEqual({ hour: 13, minute: 20 });
        expect(parseTimeOfDay('1:20 PM')).toEqual({ hour: 13, minute: 20 });
        expect(parseTimeOfDay('1:20pm')).toEqual({ hour: 13, minute: 20 });
        expect(parseTimeOfDay('9 AM')).toEqual({ hour: 9, minute: 0 });
    });
    it('handles midnight and noon, where 12-hour notation is at its worst', () => {
        expect(parseTimeOfDay('12:00 AM')).toEqual({ hour: 0, minute: 0 });
        expect(parseTimeOfDay('12:00 PM')).toEqual({ hour: 12, minute: 0 });
    });
    it('returns null instead of guessing', () => {
        expect(parseTimeOfDay('TBD')).toBeNull();
        expect(parseTimeOfDay('LC7')).toBeNull();
        expect(parseTimeOfDay('25:00')).toBeNull();
        expect(parseTimeOfDay('10:75')).toBeNull();
    });
});
describe('parseTimeRange', () => {
    it('carries an afternoon end across an unmarked range', () => {
        expect(parseTimeRange('12:00 - 1:20')).toEqual({
            start: { hour: 12, minute: 0 },
            end: { hour: 13, minute: 20 },
        });
    });
    it('applies a trailing meridiem to both ends', () => {
        expect(parseTimeRange('01:30 - 02:50 PM')).toEqual({
            start: { hour: 13, minute: 30 },
            end: { hour: 14, minute: 50 },
        });
    });
    it('handles en and em dashes, which is what word processors produce', () => {
        expect(parseTimeRange('10:30 – 12:30')).toEqual({
            start: { hour: 10, minute: 30 },
            end: { hour: 12, minute: 30 },
        });
        expect(parseTimeRange('9:00 — 10:15')).toEqual({
            start: { hour: 9, minute: 0 },
            end: { hour: 10, minute: 15 },
        });
    });
    it('leaves an explicit morning range alone', () => {
        expect(parseTimeRange('9:00 AM - 11:00 AM')).toEqual({
            start: { hour: 9, minute: 0 },
            end: { hour: 11, minute: 0 },
        });
    });
    it('copes with only a start time', () => {
        expect(parseTimeRange('2:00 PM')).toEqual({
            start: { hour: 14, minute: 0 },
            end: null,
        });
    });
    it('gives up cleanly on text that is not a range', () => {
        expect(parseTimeRange('see Brightspace')).toEqual({ start: null, end: null });
        expect(parseTimeRange(null)).toEqual({ start: null, end: null });
    });
});
describe('meetingDatesInWeek', () => {
    it('turns a week-of Monday into the actual meeting days', () => {
        expect(meetingDatesInWeek('2026-08-31', [2, 4])).toEqual([
            '2026-09-01',
            '2026-09-03',
        ]);
    });
    it('works from any day inside the week, not just its Monday', () => {
        expect(meetingDatesInWeek('2026-09-03', [2, 4])).toEqual([
            '2026-09-01',
            '2026-09-03',
        ]);
    });
    it('handles a week that straddles a month boundary', () => {
        expect(meetingDatesInWeek('2026-09-28', [2, 4])).toEqual([
            '2026-09-29',
            '2026-10-01',
        ]);
    });
    it('returns the date itself when no pattern is known', () => {
        expect(meetingDatesInWeek('2026-08-31', [])).toEqual(['2026-08-31']);
    });
    it('rejects an unparseable date', () => {
        expect(meetingDatesInWeek('not-a-date', [2, 4])).toEqual([]);
    });
});
describe('meetingPatternFrom', () => {
    it('reads ICSI 302 as stated in the syllabus', () => {
        const p = meetingPatternFrom('Tuesday/Thursday', '12:00 - 1:20');
        expect(p.days).toEqual([2, 4]);
        expect(toClockString(p.start!)).toBe('12:00:00');
        expect(toClockString(p.end!)).toBe('13:20:00');
    });
    it('reads ICSI 418Y as stated in the syllabus', () => {
        const p = meetingPatternFrom('TTh', '01:30 - 02:50 PM');
        expect(p.days).toEqual([2, 4]);
        expect(toClockString(p.start!)).toBe('13:30:00');
        expect(toClockString(p.end!)).toBe('14:50:00');
    });
});
describe('distributeAcrossMeetingDays', () => {
    it('pairs topics with days when the counts match', () => {
        const out = distributeAcrossMeetingDays(['Source Control', 'C Basics'], ['2026-09-01', '2026-09-03']);
        expect(out).toEqual([
            { item: 'Source Control', date: '2026-09-01' },
            { item: 'C Basics', date: '2026-09-03' },
        ]);
    });
    it('keeps the document order', () => {
        const out = distributeAcrossMeetingDays(['A', 'B', 'C'], ['d1', 'd2', 'd3']);
        expect(out.map(o => o.item)).toEqual(['A', 'B', 'C']);
    });
    it('puts a single topic on every meeting day', () => {
        const out = distributeAcrossMeetingDays(['Pipelining'], ['2026-10-06', '2026-10-08']);
        expect(out).toEqual([
            { item: 'Pipelining', date: '2026-10-06' },
            { item: 'Pipelining', date: '2026-10-08' },
        ]);
    });
    it('falls back to every-topic-every-day when the counts disagree', () => {
        const out = distributeAcrossMeetingDays(['A', 'B', 'C'], ['d1', 'd2']);
        expect(out).toHaveLength(6);
    });
    it('returns nothing rather than throwing on empty input', () => {
        expect(distributeAcrossMeetingDays([], ['d1'])).toEqual([]);
        expect(distributeAcrossMeetingDays(['A'], [])).toEqual([]);
    });
});
describe('parseTimeRange - implausibly early ranges', () => {
    it('reads an unmarked early-afternoon range as afternoon', () => {
        expect(parseTimeRange('1:10 - 2:30')).toEqual({
            start: { hour: 13, minute: 10 },
            end: { hour: 14, minute: 30 },
        });
        expect(parseTimeRange('2:00 - 3:15')).toEqual({
            start: { hour: 14, minute: 0 },
            end: { hour: 15, minute: 15 },
        });
    });
    it('reads six o\'clock as an evening class', () => {
        expect(parseTimeRange('6:00 - 8:40')).toEqual({
            start: { hour: 18, minute: 0 },
            end: { hour: 20, minute: 40 },
        });
    });
    it('leaves seven onwards alone', () => {
        expect(parseTimeRange('7:00 - 8:20')).toEqual({
            start: { hour: 7, minute: 0 },
            end: { hour: 8, minute: 20 },
        });
        expect(parseTimeRange('9:00 - 10:15')).toEqual({
            start: { hour: 9, minute: 0 },
            end: { hour: 10, minute: 15 },
        });
    });
    it('never overrides an explicit meridiem', () => {
        expect(parseTimeRange('1:10 AM - 2:30 AM')).toEqual({
            start: { hour: 1, minute: 10 },
            end: { hour: 2, minute: 30 },
        });
    });
    it('does not touch a range that already crosses noon', () => {
        expect(parseTimeRange('6:00 - 12:30')).toEqual({
            start: { hour: 6, minute: 0 },
            end: { hour: 12, minute: 30 },
        });
    });
    it('still fixes the contradictory case it always did', () => {
        expect(parseTimeRange('12:00 - 1:20')).toEqual({
            start: { hour: 12, minute: 0 },
            end: { hour: 13, minute: 20 },
        });
    });
});
