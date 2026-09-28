import { describe, it, expect, vi } from 'vitest';
import { checkRateLimit, rateLimitResponse } from '@/lib/ai/rate-limit';
function clientReturning(result: {
    count?: number;
    error?: {
        message: string;
    } | null;
}) {
    const builder = {
        select: vi.fn(() => builder),
        eq: vi.fn(() => builder),
        gte: vi.fn(() => Promise.resolve({ count: result.count ?? null, error: result.error ?? null })),
    };
    return { from: vi.fn(() => builder), _builder: builder } as never;
}
describe('checkRateLimit', () => {
    it('allows a user below the daily cap', async () => {
        const result = await checkRateLimit(clientReturning({ count: 5 }), 'u1', 'chat');
        expect(result.allowed).toBe(true);
        expect(result.used).toBe(5);
        expect(result.limit).toBe(200);
    });
    it('blocks exactly at the cap, not one over', async () => {
        const at = await checkRateLimit(clientReturning({ count: 200 }), 'u1', 'chat');
        expect(at.allowed).toBe(false);
        const under = await checkRateLimit(clientReturning({ count: 199 }), 'u1', 'chat');
        expect(under.allowed).toBe(true);
    });
    it('applies a different cap per interaction type', async () => {
        const analysis = await checkRateLimit(clientReturning({ count: 0 }), 'u1', 'analysis');
        expect(analysis.limit).toBe(30);
    });
    it('falls back to a default cap for an unknown type', async () => {
        const result = await checkRateLimit(clientReturning({ count: 0 }), 'u1', 'something-new');
        expect(result.limit).toBe(100);
    });
    it('fails open when the log query errors', async () => {
        const result = await checkRateLimit(clientReturning({ error: { message: 'boom' } }), 'u1', 'chat');
        expect(result.allowed).toBe(true);
    });
    it('treats a null count as zero usage', async () => {
        const result = await checkRateLimit(clientReturning({}), 'u1', 'chat');
        expect(result.allowed).toBe(true);
        expect(result.used).toBe(0);
    });
    it('reports a reset within the next 24 hours', async () => {
        const result = await checkRateLimit(clientReturning({ count: 1 }), 'u1', 'chat');
        expect(result.resetsIn).toBeGreaterThan(0);
        expect(result.resetsIn).toBeLessThanOrEqual(86400);
    });
});
describe('rateLimitResponse', () => {
    it('returns 429 with the headers a client needs to back off', async () => {
        const response = rateLimitResponse({ allowed: false, used: 200, limit: 200, resetsIn: 3600 });
        expect(response.status).toBe(429);
        expect(response.headers.get('Retry-After')).toBe('3600');
        expect(response.headers.get('X-RateLimit-Limit')).toBe('200');
        expect(response.headers.get('X-RateLimit-Remaining')).toBe('0');
        expect(await response.json()).toMatchObject({ limit: 200, used: 200 });
    });
    it('never reports negative remaining', () => {
        const response = rateLimitResponse({ allowed: false, used: 250, limit: 200, resetsIn: 60 });
        expect(response.headers.get('X-RateLimit-Remaining')).toBe('0');
    });
});
