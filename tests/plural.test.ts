import { describe, it, expect } from 'vitest';
import { pluralise, daysUntilPhrase } from '@/lib/plural';
describe('pluralise', () => {
    it('drops the s at one', () => {
        expect(pluralise(1, 'day')).toBe('1 day');
        expect(pluralise(2, 'day')).toBe('2 days');
        expect(pluralise(0, 'day')).toBe('0 days');
    });
    it('treats minus one as singular', () => {
        expect(pluralise(-1, 'day')).toBe('-1 day');
    });
    it('takes an irregular plural', () => {
        expect(pluralise(1, 'quiz', 'quizzes')).toBe('1 quiz');
        expect(pluralise(3, 'quiz', 'quizzes')).toBe('3 quizzes');
    });
});
describe('daysUntilPhrase', () => {
    it('uses the words a person would use for the urgent cases', () => {
        expect(daysUntilPhrase(0)).toBe('today');
        expect(daysUntilPhrase(1)).toBe('tomorrow');
    });
    it('counts normally further out', () => {
        expect(daysUntilPhrase(3)).toBe('in 3 days');
        expect(daysUntilPhrase(14)).toBe('in 14 days');
    });
    it('says overdue rather than a negative countdown', () => {
        expect(daysUntilPhrase(-1)).toBe('1 day overdue');
        expect(daysUntilPhrase(-5)).toBe('5 days overdue');
    });
});
