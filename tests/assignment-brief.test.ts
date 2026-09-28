import { describe, it, expect } from 'vitest';
import { getWorkValidatorPrompt } from '@/lib/ai/prompts';
import type { Assignment } from '@/types/database';
const assignment = {
    id: 'a1',
    title: 'Homework 2',
    description: null,
    instructions: null,
    topics: null,
    requirements: null,
    due_date: '2026-02-14T23:59:59.000Z',
} as unknown as Assignment;
describe('getWorkValidatorPrompt', () => {
    it('includes the brief when one is attached', () => {
        const brief = 'Prove by induction that the number of monotonic lattice paths is Catalan.';
        const prompt = getWorkValidatorPrompt(assignment, brief);
        expect(prompt).toContain('THE ASSIGNMENT DOCUMENT');
        expect(prompt).toContain('monotonic lattice paths');
    });
    it('tells the model to judge against what the brief asks for', () => {
        const prompt = getWorkValidatorPrompt(assignment, 'Answer questions 1 through 4.');
        expect(prompt.toLowerCase()).toContain('rather than against the title alone');
    });
    it('says plainly when no brief is attached', () => {
        const prompt = getWorkValidatorPrompt(assignment, null);
        expect(prompt).toContain('NO ASSIGNMENT DOCUMENT ATTACHED');
        expect(prompt.toLowerCase()).toContain('do not penalise');
    });
    it('treats whitespace-only text as no brief', () => {
        expect(getWorkValidatorPrompt(assignment, '   \n  ')).toContain('NO ASSIGNMENT DOCUMENT');
    });
    it('truncates a very long brief rather than blowing the context window', () => {
        const huge = 'x'.repeat(50000);
        const prompt = getWorkValidatorPrompt(assignment, huge);
        expect(prompt).toContain('[document truncated]');
        expect(prompt.length).toBeLessThan(20000);
    });
    it('still carries the assignment fields alongside the brief', () => {
        const prompt = getWorkValidatorPrompt(assignment, 'the brief');
        expect(prompt).toContain('Homework 2');
        expect(prompt).toContain('2026-02-14');
    });
});
