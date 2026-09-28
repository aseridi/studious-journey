import { describe, it, expect, vi, beforeEach } from 'vitest';
const getUserMock = vi.fn();
const cookieGetUserMock = vi.fn();
const handleChatMock = vi.fn();
const checkRateLimitMock = vi.fn();
vi.mock('@supabase/supabase-js', () => ({
    createClient: () => ({ auth: { getUser: getUserMock } }),
}));
vi.mock('@/lib/supabase/server', () => ({
    createServerSupabaseClient: async () => ({ auth: { getUser: cookieGetUserMock } }),
}));
vi.mock('@/lib/api/handlers/chat', () => ({
    handleChat: (...args: unknown[]) => handleChatMock(...args),
}));
vi.mock('@/lib/ai/rate-limit', async (original) => {
    const actual = await original<typeof import('@/lib/ai/rate-limit')>();
    return { ...actual, checkRateLimit: (...a: unknown[]) => checkRateLimitMock(...a) };
});
const { POST } = await import('@/app/api/v1/chat/route');
const USER = { id: 'user-1', email: 'user@example.test' };
const SESSION_ID = '3f1e6b3e-6c2a-4f6f-9c2b-1d5e7a9c4b21';
function post(body: unknown, headers: Record<string, string> = {}): Request {
    return new Request('https://example.test/api/v1/chat', {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...headers },
        body: typeof body === 'string' ? body : JSON.stringify(body),
    });
}
const AUTHED = { authorization: 'Bearer tok-123' };
beforeEach(() => {
    vi.clearAllMocks();
    getUserMock.mockResolvedValue({ data: { user: USER }, error: null });
    cookieGetUserMock.mockResolvedValue({ data: { user: null }, error: null });
    checkRateLimitMock.mockResolvedValue({ allowed: true, used: 0, limit: 200, resetsIn: 3600 });
    handleChatMock.mockResolvedValue(new Response('ok', { status: 200 }));
});
describe('POST /api/v1/chat', () => {
    it('401s without a token, and does not reach the handler', async () => {
        const response = await POST(post({ message: 'hi' }), {});
        expect(response.status).toBe(401);
        expect(handleChatMock).not.toHaveBeenCalled();
    });
    it('200s with a valid bearer token', async () => {
        const response = await POST(post({ message: 'hi' }, AUTHED), {});
        expect(response.status).toBe(200);
        expect(handleChatMock).toHaveBeenCalledOnce();
    });
    it('passes the authenticated user through to the handler', async () => {
        await POST(post({ message: 'hi' }, AUTHED), {});
        const [, auth] = handleChatMock.mock.calls[0] as [
            Request,
            {
                user: {
                    id: string;
                };
            }
        ];
        expect(auth.user.id).toBe('user-1');
    });
    it('rejects a body that is not JSON', async () => {
        const response = await POST(post('not json at all', AUTHED), {});
        expect(response.status).toBe(400);
        expect(await response.json()).toMatchObject({ error: 'Body must be valid JSON' });
        expect(handleChatMock).not.toHaveBeenCalled();
    });
    it.each([
        ['missing message', {}],
        ['empty message', { message: '' }],
        ['non-string message', { message: 42 }],
        ['bad sessionId', { message: 'hi', sessionId: 'not-a-uuid' }],
        ['bad courseId', { message: 'hi', courseId: '123' }],
    ])('400s on %s', async (_label, body) => {
        const response = await POST(post(body, AUTHED), {});
        expect(response.status).toBe(400);
        expect(handleChatMock).not.toHaveBeenCalled();
    });
    it('accepts optional sessionId and courseId when they are valid uuids', async () => {
        const response = await POST(post({ message: 'hi', sessionId: SESSION_ID, courseId: SESSION_ID }, AUTHED), {});
        expect(response.status).toBe(200);
    });
    it('429s when the daily budget is spent, before calling the model', async () => {
        checkRateLimitMock.mockResolvedValue({ allowed: false, used: 200, limit: 200, resetsIn: 1800 });
        const response = await POST(post({ message: 'hi' }, AUTHED), {});
        expect(response.status).toBe(429);
        expect(response.headers.get('Retry-After')).toBe('1800');
        expect(handleChatMock).not.toHaveBeenCalled();
    });
    it('checks the budget against the calling user', async () => {
        await POST(post({ message: 'hi' }, AUTHED), {});
        const [, userId, type] = checkRateLimitMock.mock.calls[0] as [
            unknown,
            string,
            string
        ];
        expect(userId).toBe('user-1');
        expect(type).toBe('chat');
    });
    it('forwards a body the handler can still read', async () => {
        await POST(post({ message: 'hello there' }, AUTHED), {});
        const [forwarded] = handleChatMock.mock.calls[0] as [
            Request
        ];
        await expect(forwarded.json()).resolves.toMatchObject({ message: 'hello there' });
    });
});
