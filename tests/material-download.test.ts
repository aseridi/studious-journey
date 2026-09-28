import { describe, it, expect, vi } from 'vitest';
import { fetchDownloadUrl, openDownload, downloadMaterial } from '@/lib/materials/download';
function respond(status: number, body: unknown, ok?: boolean): typeof fetch {
    return vi.fn(async () => ({
        ok: ok ?? (status >= 200 && status < 300),
        status,
        json: async () => body,
    })) as unknown as typeof fetch;
}
describe('fetchDownloadUrl', () => {
    it('returns the url and filename on success', async () => {
        const result = await fetchDownloadUrl('m1', respond(200, { url: 'https://storage/signed?token=x', filename: 'syllabus.pdf' }));
        expect(result).toEqual({
            ok: true,
            url: 'https://storage/signed?token=x',
            filename: 'syllabus.pdf',
        });
    });
    it('asks for a download rather than a view', async () => {
        const fetcher = respond(200, { url: 'u', filename: 'f' });
        await fetchDownloadUrl('m1', fetcher);
        expect(fetcher).toHaveBeenCalledWith('/api/materials/m1/url?download=1');
    });
    it('explains an expired session', async () => {
        const result = await fetchDownloadUrl('m1', respond(401, { error: 'Unauthorized' }));
        expect(result.ok).toBe(false);
        expect(result.ok === false && result.error).toMatch(/session has expired/i);
    });
    it('passes through the server\'s reason for a 404', async () => {
        const result = await fetchDownloadUrl('m1', respond(404, { error: 'This material has no uploaded file.' }));
        expect(result.ok === false && result.error).toBe('This material has no uploaded file.');
    });
    it('still reports something when the server sends no reason', async () => {
        const result = await fetchDownloadUrl('m1', respond(500, {}));
        expect(result.ok === false && result.error).toMatch(/500/);
    });
    it('survives a body that is not JSON', async () => {
        const fetcher = vi.fn(async () => ({
            ok: false,
            status: 502,
            json: async () => { throw new SyntaxError('Unexpected token <'); },
        })) as unknown as typeof fetch;
        const result = await fetchDownloadUrl('m1', fetcher);
        expect(result.ok).toBe(false);
        expect(result.ok === false && result.error).toMatch(/unexpected response \(502\)/i);
    });
    it('reports a network failure instead of throwing', async () => {
        const fetcher = vi.fn(async () => { throw new TypeError('Failed to fetch'); }) as unknown as typeof fetch;
        const result = await fetchDownloadUrl('m1', fetcher);
        expect(result.ok === false && result.error).toMatch(/could not reach the server/i);
    });
    it('refuses a 200 that carries no url', async () => {
        const result = await fetchDownloadUrl('m1', respond(200, { expiresIn: 3600 }));
        expect(result.ok).toBe(false);
        expect(result.ok === false && result.error).toMatch(/did not return a link/i);
    });
});
describe('openDownload', () => {
    it('clicks an anchor and cleans it up', async () => {
        const clicked: string[] = [];
        const anchor = {
            href: '', download: '', rel: '',
            click() { clicked.push(this.href); },
        };
        const appended: unknown[] = [];
        const removed: unknown[] = [];
        const doc = {
            createElement: () => anchor,
            body: { appendChild: (n: unknown) => appended.push(n), removeChild: (n: unknown) => removed.push(n) },
        } as unknown as Document;
        openDownload('https://storage/signed', 'notes.pdf', doc);
        expect(clicked).toEqual(['https://storage/signed']);
        expect(anchor.download).toBe('notes.pdf');
        expect(appended).toHaveLength(1);
        expect(removed).toHaveLength(1);
    });
});
describe('downloadMaterial', () => {
    it('returns null when it worked', async () => {
        const doc = {
            createElement: () => ({ href: '', download: '', rel: '', click() { } }),
            body: { appendChild() { }, removeChild() { } },
        } as unknown as Document;
        vi.stubGlobal('document', doc);
        const error = await downloadMaterial('m1', respond(200, { url: 'u', filename: 'f' }));
        expect(error).toBeNull();
        vi.unstubAllGlobals();
    });
    it('returns the message and starts nothing when it failed', async () => {
        const created: unknown[] = [];
        const doc = {
            createElement: () => { created.push(1); return { href: '', download: '', rel: '', click() { } }; },
            body: { appendChild() { }, removeChild() { } },
        } as unknown as Document;
        vi.stubGlobal('document', doc);
        const error = await downloadMaterial('m1', respond(404, { error: 'Material not found' }));
        expect(error).toBe('Material not found');
        expect(created).toHaveLength(0);
        vi.unstubAllGlobals();
    });
});
