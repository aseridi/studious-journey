import { describe, it, expect } from 'vitest';
import { siteUrl, absoluteUrl, isIndexable, PUBLIC_ROUTES, DISALLOWED } from '@/lib/site';
const env = (over: Record<string, string | undefined>) => over as NodeJS.ProcessEnv;
describe('siteUrl', () => {
    it('uses the configured app URL', () => {
        expect(siteUrl(env({ NEXT_PUBLIC_APP_URL: 'https://studybuddy.example' })))
            .toBe('https://studybuddy.example');
    });
    it('strips trailing slashes', () => {
        expect(siteUrl(env({ NEXT_PUBLIC_APP_URL: 'https://studybuddy.example/' })))
            .toBe('https://studybuddy.example');
        expect(siteUrl(env({ NEXT_PUBLIC_APP_URL: 'https://studybuddy.example///' })))
            .toBe('https://studybuddy.example');
    });
    it('adds a scheme when the env var has none', () => {
        expect(siteUrl(env({ NEXT_PUBLIC_APP_URL: 'studybuddy.example' })))
            .toBe('https://studybuddy.example');
    });
    it('falls back to localhost when unset or blank', () => {
        expect(siteUrl(env({}))).toBe('http://localhost:3000');
        expect(siteUrl(env({ NEXT_PUBLIC_APP_URL: '   ' }))).toBe('http://localhost:3000');
    });
    it('always produces something new URL() accepts', () => {
        for (const raw of ['https://a.example/', 'a.example', '', '   ']) {
            expect(() => new URL(siteUrl(env({ NEXT_PUBLIC_APP_URL: raw })))).not.toThrow();
        }
    });
});
describe('absoluteUrl', () => {
    const e = env({ NEXT_PUBLIC_APP_URL: 'https://studybuddy.example' });
    it('joins without doubling or dropping the slash', () => {
        expect(absoluteUrl('/privacy', e)).toBe('https://studybuddy.example/privacy');
        expect(absoluteUrl('privacy', e)).toBe('https://studybuddy.example/privacy');
    });
    it('renders the root as a bare origin', () => {
        expect(absoluteUrl('/', e)).toBe('https://studybuddy.example');
    });
});
describe('isIndexable', () => {
    it('is true only in production', () => {
        expect(isIndexable(env({ NEXT_PUBLIC_ENVIRONMENT: 'production' }))).toBe(true);
        expect(isIndexable(env({ NEXT_PUBLIC_ENVIRONMENT: 'staging' }))).toBe(false);
        expect(isIndexable(env({}))).toBe(false);
    });
    it('defaults to not indexable when the value is unexpected', () => {
        expect(isIndexable(env({ NEXT_PUBLIC_ENVIRONMENT: 'Production' }))).toBe(false);
        expect(isIndexable(env({ NEXT_PUBLIC_ENVIRONMENT: 'prod' }))).toBe(false);
    });
});
describe('the route lists', () => {
    it('lists only pages a signed-out visitor can actually reach', () => {
        const authGated = ['/dashboard', '/courses', '/chat', '/settings', '/admin', '/progress'];
        for (const route of PUBLIC_ROUTES as readonly string[]) {
            expect(authGated).not.toContain(route);
        }
    });
    it('never lists the same page twice', () => {
        expect(new Set(PUBLIC_ROUTES).size).toBe(PUBLIC_ROUTES.length);
    });
    it('keeps the API and every signed-in area out of crawlers', () => {
        expect(DISALLOWED).toContain('/api/');
        expect(DISALLOWED).toContain('/admin');
    });
    it('disallows nothing it also publishes', () => {
        const blocked = DISALLOWED as readonly string[];
        for (const route of PUBLIC_ROUTES as readonly string[]) {
            expect(blocked.some(d => route === d || route.startsWith(d))).toBe(false);
        }
    });
});
