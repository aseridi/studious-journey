import { describe, it, expect } from 'vitest';
import { DEEPSEEK_MODELS, GEMINI_VISION_MODEL, modelFor, type ModelPurpose, } from '@/lib/ai/models';
const env = (over: Record<string, string | undefined> = {}) => over as NodeJS.ProcessEnv;
const PURPOSES: ModelPurpose[] = ['chat', 'validation', 'extraction', 'summary'];
describe('the model names themselves', () => {
    it('has left the legacy aliases behind', () => {
        const retired = ['deepseek-chat', 'deepseek-reasoner', 'deepseek-coder'];
        for (const purpose of PURPOSES) {
            expect(retired).not.toContain(modelFor(purpose, env()));
        }
    });
    it('never points at an experimental model', () => {
        for (const purpose of PURPOSES) {
            expect(modelFor(purpose, env())).not.toMatch(/-exp$/);
        }
        expect(GEMINI_VISION_MODEL).not.toMatch(/-exp$|preview/);
    });
});
describe('modelFor', () => {
    it('gives validation the reasoning model', () => {
        expect(modelFor('validation', env())).toBe(DEEPSEEK_MODELS.reasoning);
    });
    it('keeps everything else on the fast model', () => {
        expect(modelFor('chat', env())).toBe(DEEPSEEK_MODELS.fast);
        expect(modelFor('extraction', env())).toBe(DEEPSEEK_MODELS.fast);
        expect(modelFor('summary', env())).toBe(DEEPSEEK_MODELS.fast);
    });
    it('does not put chat on the reasoning model by accident', () => {
        expect(modelFor('chat', env())).not.toBe(DEEPSEEK_MODELS.reasoning);
    });
});
describe('DEEPSEEK_MODEL_OVERRIDE', () => {
    it('forces every purpose onto one model', () => {
        const e = env({ DEEPSEEK_MODEL_OVERRIDE: 'deepseek-v4-flash' });
        for (const purpose of PURPOSES) {
            expect(modelFor(purpose, e)).toBe('deepseek-v4-flash');
        }
    });
    it('accepts a name this code has never heard of', () => {
        expect(modelFor('validation', env({ DEEPSEEK_MODEL_OVERRIDE: 'deepseek-v5-whatever' })))
            .toBe('deepseek-v5-whatever');
    });
    it('ignores an empty or whitespace value', () => {
        expect(modelFor('chat', env({ DEEPSEEK_MODEL_OVERRIDE: '' }))).toBe(DEEPSEEK_MODELS.fast);
        expect(modelFor('chat', env({ DEEPSEEK_MODEL_OVERRIDE: '   ' }))).toBe(DEEPSEEK_MODELS.fast);
    });
    it('trims a stray newline', () => {
        expect(modelFor('chat', env({ DEEPSEEK_MODEL_OVERRIDE: 'deepseek-v4-pro\n' })))
            .toBe('deepseek-v4-pro');
    });
});
describe('gemini', () => {
    it('is on the current flash-lite generation', () => {
        expect(GEMINI_VISION_MODEL).toBe('gemini-3.5-flash-lite');
    });
});
