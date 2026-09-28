import { describe, it, expect } from 'vitest';
import { shiftEvents, setEventTimes, normaliseClock } from '@/lib/calendar/bulk';
const TZ = 'America/New_York';
describe('shiftEvents', () => {
    it('moves start and end together, preserving the duration', () => {
        const out = shiftEvents([{ id: 'a', start_time: '2026-09-02T05:10:00.000Z', end_time: '2026-09-02T06:30:00.000Z' }], 12 * 60);
        expect(out[0].start_time).toBe('2026-09-02T17:10:00.000Z');
        expect(out[0].end_time).toBe('2026-09-02T18:30:00.000Z');
    });
    it('shifts backwards on a negative offset', () => {
        const out = shiftEvents([{ id: 'a', start_time: '2026-09-02T17:00:00.000Z' }], -90);
        expect(out[0].start_time).toBe('2026-09-02T15:30:00.000Z');
    });
    it('leaves an event with no end time without one', () => {
        const out = shiftEvents([{ id: 'a', start_time: '2026-09-02T17:00:00.000Z', end_time: null }], 60);
        expect(out[0].end_time).toBeNull();
    });
});
describe('setEventTimes', () => {
    it('puts each event at the clock time on its own day', () => {
        const out = setEventTimes([
            { id: 'a', start_time: '2026-09-01T05:10:00.000Z', end_time: '2026-09-01T06:30:00.000Z' },
            { id: 'b', start_time: '2026-09-03T05:10:00.000Z', end_time: '2026-09-03T06:30:00.000Z' },
        ], TZ, '13:10:00', '14:30:00');
        expect(out[0].start_time).toBe('2026-09-01T17:10:00.000Z');
        expect(out[1].start_time).toBe('2026-09-03T17:10:00.000Z');
        expect(out[0].end_time).toBe('2026-09-01T18:30:00.000Z');
    });
    it('keeps the same wall-clock time across a daylight saving change', () => {
        const out = setEventTimes([
            { id: 'sep', start_time: '2026-09-01T05:00:00.000Z' },
            { id: 'dec', start_time: '2026-12-01T05:00:00.000Z' },
        ], TZ, '13:10:00');
        expect(out[0].start_time).toBe('2026-09-01T17:10:00.000Z');
        expect(out[1].start_time).toBe('2026-12-01T18:10:00.000Z');
    });
    it('reads the day in the student timezone, not UTC', () => {
        const out = setEventTimes([{ id: 'a', start_time: '2026-09-03T02:00:00.000Z' }], TZ, '13:10:00');
        expect(out[0].start_time).toBe('2026-09-02T17:10:00.000Z');
    });
    it('preserves the original duration when no end time is given', () => {
        const out = setEventTimes([{ id: 'a', start_time: '2026-09-01T05:10:00.000Z', end_time: '2026-09-01T06:30:00.000Z' }], TZ, '13:10:00');
        expect(out[0].start_time).toBe('2026-09-01T17:10:00.000Z');
        expect(out[0].end_time).toBe('2026-09-01T18:30:00.000Z');
    });
    it('leaves an event with no end time without one', () => {
        const out = setEventTimes([{ id: 'a', start_time: '2026-09-01T05:10:00.000Z' }], TZ, '13:10:00');
        expect(out[0].end_time).toBeNull();
    });
});
describe('normaliseClock', () => {
    it('accepts both lengths', () => {
        expect(normaliseClock('13:10')).toBe('13:10:00');
        expect(normaliseClock('09:05:30')).toBe('09:05:30');
        expect(normaliseClock('9:05')).toBe('09:05:00');
    });
    it('rejects anything that is not a clock time', () => {
        expect(normaliseClock('25:00')).toBeNull();
        expect(normaliseClock('12:60')).toBeNull();
        expect(normaliseClock('1:10 PM')).toBeNull();
        expect(normaliseClock('')).toBeNull();
    });
});
