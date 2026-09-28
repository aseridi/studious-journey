import { describe, it, expect } from 'vitest';
import { refFromUrl, refFromKey, roleFromKey, compare, describeKey } from '@/lib/supabase/project-ref';
function fakeKey(payload: Record<string, unknown>): string {
    const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString('base64url');
    return `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64(payload)}.signature`;
}
const PROD = 'qrstuvwxyzabcdefghij';
const STAGING = 'abcdefghijklmnopqrst';
describe('refFromUrl', () => {
    it('reads the project ref from the subdomain', () => {
        expect(refFromUrl(`https://${PROD}.supabase.co`)).toEqual({ ref: PROD, source: 'url' });
    });
    it('reports a missing variable as missing, not as a bad value', () => {
        expect(refFromUrl(undefined).source).toBe('missing');
    });
    it('reports a value that is not a URL', () => {
        expect(refFromUrl('not-a-url').source).toBe('unparseable');
    });
});
describe('refFromKey', () => {
    it('reads the ref out of a JWT key without verifying it', () => {
        const key = fakeKey({ iss: 'supabase', ref: STAGING, role: 'service_role' });
        expect(refFromKey(key)).toEqual({ ref: STAGING, source: 'jwt' });
    });
    it('admits it cannot read the new opaque key format', () => {
        expect(refFromKey('sb_secret_abc123').source).toBe('opaque');
        expect(refFromKey('sb_publishable_abc123').source).toBe('opaque');
    });
    it('reports a key that is neither', () => {
        expect(refFromKey('garbage').source).toBe('unparseable');
    });
});
describe('roleFromKey', () => {
    it('surfaces the role, so an anon key in the service slot is visible', () => {
        expect(roleFromKey(fakeKey({ ref: PROD, role: 'anon' }))).toBe('anon');
        expect(roleFromKey(fakeKey({ ref: PROD, role: 'service_role' }))).toBe('service_role');
    });
});
describe('compare', () => {
    it('matches a key to its own project', () => {
        const url = refFromUrl(`https://${PROD}.supabase.co`);
        const key = refFromKey(fakeKey({ ref: PROD, role: 'service_role' }));
        expect(compare(url, key)).toBe('match');
    });
    it('catches the staging URL with a production key', () => {
        const url = refFromUrl(`https://${STAGING}.supabase.co`);
        const key = refFromKey(fakeKey({ ref: PROD, role: 'service_role' }));
        expect(compare(url, key)).toBe('mismatch');
    });
    it('distinguishes an unset variable from a mismatched one', () => {
        const url = refFromUrl(`https://${PROD}.supabase.co`);
        expect(compare(url, refFromKey(undefined))).toBe('missing');
    });
    it('does not call an unreadable key a mismatch', () => {
        const url = refFromUrl(`https://${PROD}.supabase.co`);
        expect(compare(url, refFromKey('sb_secret_xyz'))).toBe('unverifiable');
    });
});
describe('describeKey', () => {
    it('names the two real key formats', () => {
        expect(describeKey(fakeKey({ ref: PROD, role: 'service_role' })).format).toBe('legacy-jwt');
        expect(describeKey('sb_secret_test_fixture').format).toBe('new-secret');
        expect(describeKey('sb_publishable_P5aoMU2Qibx').format).toBe('new-publishable');
    });
    it('catches a key copied from the masked display', () => {
        const masked = describeKey('sb_secret_2x7Qd••••••••');
        expect(masked.looksMasked).toBe(true);
    });
    it('catches whitespace from a sloppy paste', () => {
        expect(describeKey('sb_secret_abc\n').hasWhitespace).toBe(true);
        expect(describeKey(' sb_secret_abc').hasWhitespace).toBe(true);
    });
    it('never returns the key material', () => {
        const key = 'sb_secret_fixture_not_live';
        const shape = describeKey(key);
        expect(shape.prefix).toBe('sb_secret_');
        expect(JSON.stringify(shape)).not.toContain('fixture_not_live');
    });
    it('reports an unset variable without pretending it is malformed', () => {
        expect(describeKey(undefined).present).toBe(false);
    });
});
