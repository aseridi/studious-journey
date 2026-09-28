import { describe, it, expect, vi, beforeEach } from 'vitest';
const deleteAccountMock = vi.fn();
const purgeUserContentMock = vi.fn();
const createAdminClientMock = vi.fn(() => ({ admin: true }));
vi.mock('@/lib/supabase/server', () => ({
    createAdminClient: () => createAdminClientMock(),
}));
vi.mock('@/lib/account/purge', () => ({
    deleteAccount: (...a: unknown[]) => deleteAccountMock(...a),
    purgeUserContent: (...a: unknown[]) => purgeUserContentMock(...a),
}));
import { CONFIRMATION, readConfirmation, handleDeleteAccount, handleClearData, } from '@/lib/api/handlers/delete-account';
function report(over: Partial<Record<string, unknown>> = {}) {
    return {
        userId: 'user-a',
        tables: [
            { table: 'courses', deleted: 2, error: null },
            { table: 'assignments', deleted: 5, error: null },
        ],
        buckets: [
            { bucket: 'materials', removed: 3, errors: [] },
            { bucket: 'submissions', removed: 1, errors: [] },
            { bucket: 'feedback-screenshots', removed: 0, errors: [] },
        ],
        accountDeleted: false,
        errors: [],
        ok: true,
        ...over,
    };
}
function post(body?: unknown): Request {
    return new Request('http://localhost/api/user/account', {
        method: 'DELETE',
        ...(body === undefined
            ? {}
            : { body: typeof body === 'string' ? body : JSON.stringify(body) }),
    });
}
beforeEach(() => {
    vi.clearAllMocks();
    deleteAccountMock.mockResolvedValue(report({ accountDeleted: true }));
    purgeUserContentMock.mockResolvedValue(report());
});
describe('readConfirmation', () => {
    it('reads the typed word', async () => {
        expect(await readConfirmation(post({ confirm: 'DELETE' }))).toBe('DELETE');
    });
    it('returns null for a request with no body at all', async () => {
        expect(await readConfirmation(post())).toBeNull();
    });
    it('returns null for a body that is not JSON', async () => {
        expect(await readConfirmation(post('confirm=DELETE'))).toBeNull();
    });
    it('returns null when confirm is not a string', async () => {
        expect(await readConfirmation(post({ confirm: true }))).toBeNull();
        expect(await readConfirmation(post({ confirm: ['DELETE'] }))).toBeNull();
        expect(await readConfirmation(post({}))).toBeNull();
    });
});
describe('handleDeleteAccount', () => {
    it('refuses without the confirmation, and starts nothing', async () => {
        const res = await handleDeleteAccount(post({}), 'user-a', 'a@example.com');
        expect(res.status).toBe(400);
        expect(deleteAccountMock).not.toHaveBeenCalled();
        expect(createAdminClientMock).not.toHaveBeenCalled();
    });
    it('is case sensitive', async () => {
        const res = await handleDeleteAccount(post({ confirm: 'delete' }), 'user-a', null);
        expect(res.status).toBe(400);
        expect(deleteAccountMock).not.toHaveBeenCalled();
    });
    it('tells the caller exactly what to send', async () => {
        const res = await handleDeleteAccount(post({}), 'user-a', null);
        const body = await res.json();
        expect(body.error).toContain(CONFIRMATION);
    });
    it('deletes the account the caller named, not the one in the body', async () => {
        await handleDeleteAccount(post({ confirm: 'DELETE', userId: 'someone-else' }), 'user-a', 'a@example.com');
        expect(deleteAccountMock).toHaveBeenCalledWith({ admin: true }, 'user-a');
    });
    it('reports what was removed', async () => {
        const res = await handleDeleteAccount(post({ confirm: 'DELETE' }), 'user-a', 'a@example.com');
        const body = await res.json();
        expect(res.status).toBe(200);
        expect(body.success).toBe(true);
        expect(body.deleted).toEqual({ id: 'user-a', email: 'a@example.com' });
        expect(body.cleared.rows).toBe(7);
        expect(body.cleared.files).toBe(4);
    });
    it('fails loudly when the account is still there', async () => {
        deleteAccountMock.mockResolvedValue(report({ ok: false, errors: ['materials: listing failed'], accountDeleted: false }));
        const res = await handleDeleteAccount(post({ confirm: 'DELETE' }), 'user-a', null);
        const body = await res.json();
        expect(res.status).toBe(500);
        expect(body.success).toBeUndefined();
        expect(body.details).toEqual(['materials: listing failed']);
    });
    it('still says what it managed to clear when it fails', async () => {
        deleteAccountMock.mockResolvedValue(report({ ok: false, errors: ['boom'] }));
        const body = await (await handleDeleteAccount(post({ confirm: 'DELETE' }), 'user-a', null)).json();
        expect(body.cleared.rows).toBe(7);
        expect(body.cleared.tables).toHaveLength(2);
    });
});
describe('handleClearData', () => {
    it('never deletes the account', async () => {
        await handleClearData('user-a');
        expect(purgeUserContentMock).toHaveBeenCalledWith({ admin: true }, 'user-a');
        expect(deleteAccountMock).not.toHaveBeenCalled();
    });
    it('needs no confirmation, because the account survives', async () => {
        const res = await handleClearData('user-a');
        expect(res.status).toBe(200);
    });
    it('reports the counts', async () => {
        const body = await (await handleClearData('user-a')).json();
        expect(body.success).toBe(true);
        expect(body.cleared.rows).toBe(7);
        expect(body.cleared.files).toBe(4);
    });
    it('returns 500 with the reasons when something refused', async () => {
        purgeUserContentMock.mockResolvedValue(report({
            ok: false,
            errors: ['ai_interaction_logs: permission denied', 'feedback: permission denied'],
        }));
        const res = await handleClearData('user-a');
        const body = await res.json();
        expect(res.status).toBe(500);
        expect(body.success).toBeUndefined();
        expect(body.details).toHaveLength(2);
    });
});
