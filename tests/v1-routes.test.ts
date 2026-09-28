import { describe, it, expect, vi, beforeEach } from 'vitest';
const getUserMock = vi.fn();
const cookieGetUserMock = vi.fn();
const checkRateLimitMock = vi.fn();
const handlers = {
    validate: vi.fn(),
    parse: vi.fn(),
    analyze: vi.fn(),
};
vi.mock('@supabase/supabase-js', () => ({
    createClient: () => ({ auth: { getUser: getUserMock } }),
}));
vi.mock('@/lib/supabase/server', () => ({
    createServerSupabaseClient: async () => ({ auth: { getUser: cookieGetUserMock } }),
    createClient: async () => ({ auth: { getUser: cookieGetUserMock } }),
}));
vi.mock('@/lib/api/handlers/validate-submission', () => ({
    handleValidateSubmission: (...a: unknown[]) => handlers.validate(...a),
}));
vi.mock('@/lib/api/handlers/parse-material', () => ({
    handleParseMaterial: (...a: unknown[]) => handlers.parse(...a),
}));
vi.mock('@/lib/api/handlers/analyze-material', () => ({
    handleAnalyzeMaterial: (...a: unknown[]) => handlers.analyze(...a),
}));
vi.mock('@/lib/ai/rate-limit', async (original) => {
    const actual = await original<typeof import('@/lib/ai/rate-limit')>();
    return { ...actual, checkRateLimit: (...a: unknown[]) => checkRateLimitMock(...a) };
});
const { POST: validatePOST } = await import('@/app/api/v1/submissions/validate/route');
const { POST: parsePOST } = await import('@/app/api/v1/materials/parse/route');
const { POST: analyzePOST } = await import('@/app/api/v1/materials/analyze/route');
const USER = { id: 'user-1', email: 'user@example.test' };
const UUID = '3f1e6b3e-6c2a-4f6f-9c2b-1d5e7a9c4b21';
const AUTHED = { authorization: 'Bearer tok-123' };
function post(body: unknown, headers: Record<string, string> = {}) {
    return new Request('https://example.test/api/v1/x', {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...headers },
        body: typeof body === 'string' ? body : JSON.stringify(body),
    });
}
beforeEach(() => {
    vi.clearAllMocks();
    getUserMock.mockResolvedValue({ data: { user: USER }, error: null });
    cookieGetUserMock.mockResolvedValue({ data: { user: null }, error: null });
    checkRateLimitMock.mockResolvedValue({ allowed: true, used: 0, limit: 50, resetsIn: 3600 });
    Object.values(handlers).forEach(h => h.mockResolvedValue(new Response('ok', { status: 200 })));
});
const cases = [
    {
        name: 'validate submission',
        route: (r: Request) => validatePOST(r, {}),
        handler: handlers.validate,
        valid: { assignmentId: UUID, content: 'my homework answer' },
        invalid: [
            ['missing assignmentId', { content: 'x' }],
            ['non-uuid assignmentId', { assignmentId: 'nope', content: 'x' }],
            ['empty content', { assignmentId: UUID, content: '' }],
            ['bad submissionType', { assignmentId: UUID, content: 'x', submissionType: 'video' }],
        ] as Array<[
            string,
            Record<string, unknown>
        ]>,
        limitType: 'validation',
    },
    {
        name: 'parse material',
        route: (r: Request) => parsePOST(r, {}),
        handler: handlers.parse,
        valid: { content: 'Homework due Tuesday on induction', courseId: UUID },
        invalid: [
            ['missing courseId', { content: 'x' }],
            ['non-uuid courseId', { content: 'x', courseId: '12' }],
            ['empty content', { content: '', courseId: UUID }],
        ] as Array<[
            string,
            Record<string, unknown>
        ]>,
        limitType: 'parse',
    },
    {
        name: 'analyze material',
        route: (r: Request) => analyzePOST(r, {}),
        handler: handlers.analyze,
        valid: { materialId: UUID },
        invalid: [
            ['missing materialId', {}],
            ['non-uuid materialId', { materialId: 'abc' }],
        ] as Array<[
            string,
            Record<string, unknown>
        ]>,
        limitType: 'analysis',
    },
];
for (const c of cases) {
    describe(`POST /api/v1 — ${c.name}`, () => {
        it('401s without a token and never reaches the handler', async () => {
            const res = await c.route(post(c.valid));
            expect(res.status).toBe(401);
            expect(c.handler).not.toHaveBeenCalled();
        });
        it('200s with a valid bearer token', async () => {
            const res = await c.route(post(c.valid, AUTHED));
            expect(res.status).toBe(200);
            expect(c.handler).toHaveBeenCalledOnce();
        });
        it('passes the authenticated user through', async () => {
            await c.route(post(c.valid, AUTHED));
            const [, auth] = c.handler.mock.calls[0] as [
                Request,
                {
                    user: {
                        id: string;
                    };
                }
            ];
            expect(auth.user.id).toBe('user-1');
        });
        it('rejects a non-JSON body', async () => {
            const res = await c.route(post('not json', AUTHED));
            expect(res.status).toBe(400);
            expect(c.handler).not.toHaveBeenCalled();
        });
        it.each(c.invalid)('400s on %s', async (_label, body) => {
            const res = await c.route(post(body, AUTHED));
            expect(res.status).toBe(400);
            expect(c.handler).not.toHaveBeenCalled();
        });
        it('429s before calling the model when the budget is spent', async () => {
            checkRateLimitMock.mockResolvedValue({ allowed: false, used: 50, limit: 50, resetsIn: 900 });
            const res = await c.route(post(c.valid, AUTHED));
            expect(res.status).toBe(429);
            expect(res.headers.get('Retry-After')).toBe('900');
            expect(c.handler).not.toHaveBeenCalled();
        });
        it(`meters against the "${c.limitType}" budget for the calling user`, async () => {
            await c.route(post(c.valid, AUTHED));
            const [, userId, type] = checkRateLimitMock.mock.calls[0] as [
                unknown,
                string,
                string
            ];
            expect(userId).toBe('user-1');
            expect(type).toBe(c.limitType);
        });
        it('forwards a body the handler can still read', async () => {
            await c.route(post(c.valid, AUTHED));
            const [forwarded] = c.handler.mock.calls[0] as [
                Request
            ];
            await expect(forwarded.json()).resolves.toMatchObject(c.valid);
        });
    });
}
