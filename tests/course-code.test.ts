import { describe, it, expect } from 'vitest';
import { compareCourseCode } from '@/lib/course-code';
describe('compareCourseCode', () => {
    it('matches the same course written differently', () => {
        expect(compareCourseCode('ICSI 302', 'ICSI302')).toBe('match');
        expect(compareCourseCode('icsi 418y', 'ICSI418Y')).toBe('match');
        expect(compareCourseCode('ICSI-302', 'ICSI 302')).toBe('match');
    });
    it('matches either half of a cross-listing', () => {
        expect(compareCourseCode('ICSI 302/333', 'ICSI 302')).toBe('match');
        expect(compareCourseCode('ICSI 302/333', 'ICSI 333')).toBe('match');
    });
    it('tolerates a suffix on one side only', () => {
        expect(compareCourseCode('ICSI 418Y', 'ICSI 418')).toBe('match');
        expect(compareCourseCode('ICSI 418', 'ICSI 418Y')).toBe('match');
    });
    it('catches the real mistake', () => {
        expect(compareCourseCode('ICSI 302/333', 'ICSI418Y')).toBe('mismatch');
        expect(compareCourseCode('ICSI 302', 'ICSI 418Y')).toBe('mismatch');
        expect(compareCourseCode('MATH 220', 'ICSI 302')).toBe('mismatch');
    });
    it('says unknown rather than mismatch when it cannot tell', () => {
        expect(compareCourseCode(null, 'ICSI 302')).toBe('unknown');
        expect(compareCourseCode('', 'ICSI 302')).toBe('unknown');
        expect(compareCourseCode('ICSI 302', null)).toBe('unknown');
        expect(compareCourseCode('   ', 'ICSI 302')).toBe('unknown');
    });
    it('does not match two different numbers in the same department', () => {
        expect(compareCourseCode('ICSI 210', 'ICSI 213')).toBe('mismatch');
    });
});
