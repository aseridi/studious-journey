import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
vi.mock('@/lib/ai/logger', () => ({
    logAIInteraction: vi.fn(async () => { }),
    startTimer: () => () => 1,
}));
const { createMaterialEmbeddings, generateEmbeddings, EMBEDDING_DIMENSION } = await import('@/lib/ai/embeddings');
const fetchMock = vi.fn();
const vec = () => Array.from({ length: EMBEDDING_DIMENSION }, () => 0.1);
function stubClient() {
    const inserted: unknown[][] = [];
    return {
        client: { from: () => ({ insert: async (rows: unknown[]) => { inserted.push(rows); return { error: null }; } }) },
        inserted,
    };
}
beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
    vi.stubEnv('GEMINI_API_KEY', 'test-key');
    fetchMock.mockReset();
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
const okBatch = (n: number) => ({
    ok: true, status: 200,
    json: async () => ({ embeddings: Array.from({ length: n }, () => ({ values: vec() })) }),
    text: async () => '',
});
describe('generateEmbeddings', () => {
    it('sends one request for many texts', async () => {
        fetchMock.mockResolvedValue(okBatch(3));
        const out = await generateEmbeddings(['a', 'b', 'c']);
        expect(fetchMock).toHaveBeenCalledOnce();
        expect(out).toHaveLength(3);
        const [url, init] = fetchMock.mock.calls[0] as [
            string,
            RequestInit
        ];
        expect(url).toContain('batchEmbedContents');
        expect(JSON.parse(init.body as string).requests).toHaveLength(3);
    });
    it('keeps results aligned when the API returns fewer than requested', async () => {
        fetchMock.mockResolvedValue(okBatch(2));
        const out = await generateEmbeddings(['a', 'b', 'c']);
        expect(out).toHaveLength(3);
        expect(out[2]).toEqual([]);
    });
    it('returns empty vectors, not a throw, when the API errors', async () => {
        fetchMock.mockResolvedValue({ ok: false, status: 500, text: async () => 'boom' });
        expect(await generateEmbeddings(['a', 'b'])).toEqual([[], []]);
    });
    it('makes no request without an API key', async () => {
        vi.stubEnv('GEMINI_API_KEY', '');
        expect(await generateEmbeddings(['a'])).toEqual([[]]);
        expect(fetchMock).not.toHaveBeenCalled();
    });
});
describe('createMaterialEmbeddings', () => {
    const longDoc = 'Mathematical induction and lattice paths. '.repeat(400);
    it('indexes every chunk of a long document, not just the first', async () => {
        fetchMock.mockImplementation(async (_u, init) => {
            const n = JSON.parse((init as RequestInit).body as string).requests.length;
            return okBatch(n);
        });
        const { client, inserted } = stubClient();
        const result = await createMaterialEmbeddings(client as never, 'm1', 'c1', longDoc);
        expect(result.indexed).toBeGreaterThan(10);
        expect(result.skipped).toBe(0);
        expect(inserted).toHaveLength(1);
        expect(inserted[0]).toHaveLength(result.indexed);
    });
    it('uses far fewer API calls than chunks', async () => {
        fetchMock.mockImplementation(async (_u, init) => {
            const n = JSON.parse((init as RequestInit).body as string).requests.length;
            return okBatch(n);
        });
        const { client } = stubClient();
        const result = await createMaterialEmbeddings(client as never, 'm1', 'c1', longDoc);
        expect(fetchMock.mock.calls.length).toBeLessThan(result.indexed / 10);
    });
    it('numbers chunks consecutively across batch boundaries', async () => {
        fetchMock.mockImplementation(async (_u, init) => {
            const n = JSON.parse((init as RequestInit).body as string).requests.length;
            return okBatch(n);
        });
        const { client, inserted } = stubClient();
        await createMaterialEmbeddings(client as never, 'm1', 'c1', longDoc);
        const indexes = (inserted[0] as Array<{
            chunk_index: number;
        }>).map(r => r.chunk_index);
        expect(indexes).toEqual([...indexes].sort((a, b) => a - b));
        expect(new Set(indexes).size).toBe(indexes.length);
    });
    it('reports zero indexed when every embedding fails', async () => {
        fetchMock.mockResolvedValue({ ok: false, status: 429, text: async () => 'rate limited' });
        const { client, inserted } = stubClient();
        const result = await createMaterialEmbeddings(client as never, 'm1', 'c1', longDoc);
        expect(result.indexed).toBe(0);
        expect(result.skipped).toBeGreaterThan(0);
        expect(inserted).toHaveLength(0);
    });
    it('does nothing for text too short to chunk', async () => {
        const { client } = stubClient();
        const result = await createMaterialEmbeddings(client as never, 'm1', 'c1', 'tiny');
        expect(result).toEqual({ indexed: 0, skipped: 0 });
        expect(fetchMock).not.toHaveBeenCalled();
    });
});
