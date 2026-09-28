import { describe, it, expect, vi, beforeEach } from 'vitest';
const getUserMock = vi.fn();
const cookieGetUserMock = vi.fn();
const createSupabaseClientMock = vi.fn();
vi.mock('@supabase/supabase-js', () => ({
    createClient: (...args: unknown[]) => {
        createSupabaseClientMock(...args);
        return { auth: { getUser: getUserMock } };
    },
}));
vi.mock('@/lib/supabase/server', () => ({
    createServerSupabaseClient: async () => ({ auth: { getUser: cookieGetUserMock } }),
}));
const { getUser, requireUser, withAuth, UnauthorizedError } = await import('@/lib/auth/getUser');
const USER = { id: 'user-1', email: 'user@example.test' };
function req(headers: Record<string, string> = {}): Request {
    return new Request('https://example.test/api/v1/chat', { method: 'POST', headers });
}
beforeEach(() => {
    vi.clearAllMocks();
    getUserMock.mockReset();
    cookieGetUserMock.mockReset();
});
describe('getUser', () => {
    it('authenticates a bearer token', async () => {
        getUserMock.mockResolvedValue({ data: { user: USER }, error: null });
        const result = await getUser(req({ authorization: 'Bearer tok-123' }));
        expect(result?.user.id).toBe('user-1');
        expect(result?.via).toBe('bearer');
        expect(getUserMock).toHaveBeenCalledWith('tok-123');
    });
    it('sends the caller JWT on the client, so RLS still applies', async () => {
        getUserMock.mockResolvedValue({ data: { user: USER }, error: null });
        await getUser(req({ authorization: 'Bearer tok-123' }));
        const [, key, options] = createSupabaseClientMock.mock.calls[0] as [
            string,
            string,
            {
                global: {
                    headers: Record<string, string>;
                };
            }
        ];
        expect(options.global.headers.Authorization).toBe('Bearer tok-123');
        expect(key).toBe('test-anon-key');
        expect(key).not.toBe('test-service-key');
    });
    it('falls back to the cookie session when there is no header', async () => {
        cookieGetUserMock.mockResolvedValue({ data: { user: USER }, error: null });
        const result = await getUser(req());
        expect(result?.via).toBe('cookie');
        expect(getUserMock).not.toHaveBeenCalled();
    });
    it('returns null for an invalid token rather than falling back to cookies', async () => {
        getUserMock.mockResolvedValue({ data: { user: null }, error: { message: 'bad jwt' } });
        cookieGetUserMock.mockResolvedValue({ data: { user: USER }, error: null });
        const result = await getUser(req({ authorization: 'Bearer nope' }));
        expect(result).toBeNull();
        expect(cookieGetUserMock).not.toHaveBeenCalled();
    });
    it('returns null when neither transport identifies a user', async () => {
        cookieGetUserMock.mockResolvedValue({ data: { user: null }, error: null });
        expect(await getUser(req())).toBeNull();
    });
    it.each([
        ['no scheme', 'tok-123'],
        ['wrong scheme', 'Basic tok-123'],
        ['empty token', 'Bearer '],
    ])('ignores a malformed header: %s', async (_label, header) => {
        cookieGetUserMock.mockResolvedValue({ data: { user: null }, error: null });
        expect(await getUser(req({ authorization: header }))).toBeNull();
        expect(getUserMock).not.toHaveBeenCalled();
    });
    it('accepts a lowercase bearer scheme', async () => {
        getUserMock.mockResolvedValue({ data: { user: USER }, error: null });
        const result = await getUser(req({ authorization: 'bearer tok-123' }));
        expect(result?.via).toBe('bearer');
    });
});
describe('requireUser', () => {
    it('throws UnauthorizedError instead of returning null', async () => {
        cookieGetUserMock.mockResolvedValue({ data: { user: null }, error: null });
        await expect(requireUser(req())).rejects.toBeInstanceOf(UnauthorizedError);
    });
});
describe('withAuth', () => {
    it('returns 401 JSON without running the handler', async () => {
        cookieGetUserMock.mockResolvedValue({ data: { user: null }, error: null });
        const handler = vi.fn();
        const response = await withAuth(handler)(req(), {});
        expect(response.status).toBe(401);
        expect(await response.json()).toEqual({ error: 'Unauthorized' });
        expect(handler).not.toHaveBeenCalled();
    });
    it('passes the resolved user through to the handler', async () => {
        getUserMock.mockResolvedValue({ data: { user: USER }, error: null });
        const handler = vi.fn(async (_r, auth) => Response.json({ id: auth.user.id }));
        const response = await withAuth(handler)(req({ authorization: 'Bearer tok' }), {});
        expect(response.status).toBe(200);
        expect(await response.json()).toEqual({ id: 'user-1' });
    });
});
