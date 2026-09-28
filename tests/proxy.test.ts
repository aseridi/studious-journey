import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { proxy } from '@/proxy';
const root = join(__dirname, '..');
describe('proxy placement', () => {
    it('lives beside the app directory, where Next.js looks for it', () => {
        expect(existsSync(join(root, 'src', 'app'))).toBe(true);
        expect(existsSync(join(root, 'src', 'proxy.ts'))).toBe(true);
    });
    it('is not left at the repository root, where it would be ignored', () => {
        expect(existsSync(join(root, 'proxy.ts'))).toBe(false);
    });
});
function requestFor(path: string, cookies: Record<string, string> = {}) {
    const url = `https://example.test${path}`;
    return {
        nextUrl: new URL(url),
        url,
        cookies: {
            get: (name: string) => name in cookies ? { name, value: cookies[name] } : undefined,
            set: () => { },
        },
        headers: new Headers(),
    } as never;
}
describe('protected routes', () => {
    const protectedPaths = [
        '/admin',
        '/dashboard',
        '/chat',
        '/assignments',
        '/calendar',
        '/courses',
        '/materials',
        '/notifications',
        '/settings',
        '/progress',
    ];
    it.each(protectedPaths)('redirects an anonymous visitor away from %s', async (path) => {
        const response = await proxy(requestFor(path));
        expect(response.status).toBe(307);
        const location = response.headers.get('location') ?? '';
        expect(location).toContain('/login');
    });
    it('preserves where the visitor was going, so login can return them', async () => {
        const response = await proxy(requestFor('/admin'));
        const location = response.headers.get('location') ?? '';
        expect(location).toContain('redirect=%2Fadmin');
    });
    it.each(['/', '/login', '/signup', '/reset-password'])('leaves the public route %s alone', async (path) => {
        const response = await proxy(requestFor(path));
        expect(response.status).not.toBe(307);
    });
});
