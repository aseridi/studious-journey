import { describe, it, expect } from 'vitest';
import { emptyDayBuckets, countByDay, toTrend } from '@/lib/stats/trend';
const NY = 'America/New_York';
describe('emptyDayBuckets', () => {
    it('ends on today in the student timezone, not in UTC', () => {
        const b = emptyDayBuckets(3, NY, new Date('2026-09-03T01:30:00Z'));
        expect(Object.keys(b)).toEqual(['2026-08-31', '2026-09-01', '2026-09-02']);
    });
    it('returns them oldest first, all zeroed', () => {
        const b = emptyDayBuckets(4, NY, new Date('2026-09-10T16:00:00Z'));
        expect(Object.keys(b)).toEqual(['2026-09-07', '2026-09-08', '2026-09-09', '2026-09-10']);
        expect(Object.values(b)).toEqual([0, 0, 0, 0]);
    });
    it('crosses a month boundary', () => {
        const b = emptyDayBuckets(3, NY, new Date('2026-10-01T16:00:00Z'));
        expect(Object.keys(b)).toEqual(['2026-09-29', '2026-09-30', '2026-10-01']);
    });
    it('keeps whole local days across a daylight saving change', () => {
        const b = emptyDayBuckets(4, NY, new Date('2026-11-02T16:00:00Z'));
        expect(Object.keys(b)).toEqual(['2026-10-30', '2026-10-31', '2026-11-01', '2026-11-02']);
    });
});
describe('countByDay', () => {
    it('counts an evening submission on the day it was made', () => {
        const buckets = emptyDayBuckets(3, NY, new Date('2026-09-02T16:00:00Z'));
        const { buckets: filled } = countByDay(['2026-09-02T00:00:00Z'], buckets, NY);
        expect(filled['2026-09-01']).toBe(1);
        expect(filled['2026-09-02']).toBe(0);
    });
    it('counts a morning submission on the same day either way', () => {
        const buckets = emptyDayBuckets(3, NY, new Date('2026-09-02T16:00:00Z'));
        const { buckets: filled } = countByDay(['2026-09-02T14:00:00Z'], buckets, NY);
        expect(filled['2026-09-02']).toBe(1);
    });
    it('reports what fell outside the window instead of dropping it', () => {
        const buckets = emptyDayBuckets(2, NY, new Date('2026-09-02T16:00:00Z'));
        const { counted, outside } = countByDay(['2026-09-02T14:00:00Z', '2026-07-04T14:00:00Z'], buckets, NY);
        expect(counted).toBe(1);
        expect(outside).toBe(1);
    });
    it('ignores null timestamps without counting them as outside', () => {
        const buckets = emptyDayBuckets(2, NY, new Date('2026-09-02T16:00:00Z'));
        const { counted, outside } = countByDay([null, undefined], buckets, NY);
        expect(counted).toBe(0);
        expect(outside).toBe(0);
    });
    it('does not mutate the buckets it was given', () => {
        const buckets = emptyDayBuckets(2, NY, new Date('2026-09-02T16:00:00Z'));
        countByDay(['2026-09-02T14:00:00Z'], buckets, NY);
        expect(Object.values(buckets)).toEqual([0, 0]);
    });
    it('follows the student to another timezone', () => {
        const ts = '2026-09-01T23:00:00Z';
        const ny = countByDay([ts], emptyDayBuckets(3, NY, new Date('2026-09-02T16:00:00Z')), NY);
        expect(ny.buckets['2026-09-01']).toBe(1);
        const berlin = countByDay([ts], emptyDayBuckets(3, 'Europe/Berlin', new Date('2026-09-02T16:00:00Z')), 'Europe/Berlin');
        expect(berlin.buckets['2026-09-02']).toBe(1);
    });
});
describe('toTrend', () => {
    it('returns points oldest first', () => {
        const trend = toTrend({ '2026-09-02': 3, '2026-08-31': 1, '2026-09-01': 2 });
        expect(trend.map(p => p.date)).toEqual(['2026-08-31', '2026-09-01', '2026-09-02']);
        expect(trend.map(p => p.count)).toEqual([1, 2, 3]);
    });
});
