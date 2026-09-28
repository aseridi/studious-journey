import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseFile, parsePDF, parseDOCX, chunkText } from '@/lib/files/parser';
const fixture = (name: string) => readFileSync(join(__dirname, 'fixtures', name));
describe('parsePDF', () => {
    it('extracts text from a real PDF', async () => {
        const result = await parsePDF(fixture('sample.pdf'));
        expect(result.text).toContain('Mathematical induction');
        expect(result.text).toContain('Catalan numbers');
        expect(result.text.trim().length).toBeGreaterThan(50);
    });
    it('reports the page count', async () => {
        const result = await parsePDF(fixture('sample.pdf'));
        expect(result.metadata?.pages).toBe(2);
    });
    it('reads text from every page, not just the first', async () => {
        const result = await parsePDF(fixture('sample.pdf'));
        expect(result.text).toContain('recursion');
    });
});
describe('parseDOCX', () => {
    it('extracts text from a real Word document', async () => {
        const result = await parseDOCX(fixture('sample.docx'));
        expect(result.text).toContain('Recursion and dynamic programming');
        expect(result.text).toContain('memoization');
    });
});
describe('parseFile', () => {
    it.each([
        ['sample.pdf', 'Mathematical induction'],
        ['sample.docx', 'Recursion and dynamic'],
    ])('dispatches on extension: %s', async (name, expected) => {
        const result = await parseFile(fixture(name), name);
        expect(result.text).toContain(expected);
    });
    it('rejects an unsupported extension rather than returning empty text', async () => {
        await expect(parseFile(Buffer.from('x'), 'notes.pages')).rejects.toThrow(/Unsupported/i);
    });
});
describe('chunkText', () => {
    it('produces chunks from extracted PDF text', async () => {
        const { text } = await parsePDF(fixture('sample.pdf'));
        const chunks = chunkText(text);
        expect(chunks.length).toBeGreaterThan(0);
        expect(chunks.join(' ')).toContain('Mathematical induction');
    });
});
