import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
vi.mock('@/lib/ai/logger', () => ({
    logAIInteraction: vi.fn(async () => { }),
    startTimer: () => () => 5,
}));
const { generateEmbedding, EMBEDDING_DIMENSION } = await import('@/lib/ai/embeddings');
const fetchMock = vi.fn();
const vector = (n = EMBEDDING_DIMENSION) => Array.from({ length: n }, (_, i) => i / n);
beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
    vi.stubEnv('GEMINI_API_KEY', 'test-key');
    fetchMock.mockReset();
});
afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
});
function ok(body: unknown) {
    return { ok: true, status: 200, json: async () => body, text: async () => JSON.stringify(body) };
}
describe('generateEmbedding', () => {
    it('returns the vector from the gemini-embedding-2 response shape', async () => {
        fetchMock.mockResolvedValue(ok({ embeddings: [{ values: vector() }] }));
        const result = await generateEmbedding('mathematical induction');
        expect(result).toHaveLength(EMBEDDING_DIMENSION);
    });
    it('also accepts the older singular response shape', async () => {
        fetchMock.mockResolvedValue(ok({ embedding: { values: vector() } }));
        expect(await generateEmbedding('lattice paths')).toHaveLength(EMBEDDING_DIMENSION);
    });
    it('sends the key as a header and requests 768 dimensions', async () => {
        fetchMock.mockResolvedValue(ok({ embeddings: [{ values: vector() }] }));
        await generateEmbedding('recursion');
        const [url, init] = fetchMock.mock.calls[0] as [
            string,
            RequestInit
        ];
        expect(url).toContain('gemini-embedding-2:embedContent');
        expect((init.headers as Record<string, string>)['x-goog-api-key']).toBe('test-key');
        const body = JSON.parse(init.body as string);
        expect(body.output_dimensionality).toBe(768);
        expect(body.content.parts[0].text).toContain('recursion');
    });
    it('distinguishes documents from queries via the task prefix', async () => {
        fetchMock.mockResolvedValue(ok({ embeddings: [{ values: vector() }] }));
        await generateEmbedding('catalan numbers', 'document');
        await generateEmbedding('catalan numbers', 'query');
        const first = JSON.parse((fetchMock.mock.calls[0][1] as RequestInit).body as string);
        const second = JSON.parse((fetchMock.mock.calls[1][1] as RequestInit).body as string);
        expect(first.content.parts[0].text).toContain('document:');
        expect(second.content.parts[0].text).toContain('query:');
        expect(first.content.parts[0].text).not.toBe(second.content.parts[0].text);
    });
    it('returns empty without an API key, and does not call the API', async () => {
        vi.stubEnv('GEMINI_API_KEY', '');
        expect(await generateEmbedding('anything')).toEqual([]);
        expect(fetchMock).not.toHaveBeenCalled();
    });
    it('returns empty on an API error rather than throwing', async () => {
        fetchMock.mockResolvedValue({ ok: false, status: 429, text: async () => 'rate limited' });
        expect(await generateEmbedding('anything')).toEqual([]);
    });
    it('returns empty on a network failure rather than throwing', async () => {
        fetchMock.mockRejectedValue(new Error('ECONNRESET'));
        expect(await generateEmbedding('anything')).toEqual([]);
    });
    it('rejects a vector of the wrong width', async () => {
        fetchMock.mockResolvedValue(ok({ embeddings: [{ values: vector(1536) }] }));
        expect(await generateEmbedding('anything')).toEqual([]);
    });
    it('truncates very long input', async () => {
        fetchMock.mockResolvedValue(ok({ embeddings: [{ values: vector() }] }));
        await generateEmbedding('x'.repeat(20000));
        const body = JSON.parse((fetchMock.mock.calls[0][1] as RequestInit).body as string);
        expect(body.content.parts[0].text.length).toBeLessThan(8200);
    });
});
