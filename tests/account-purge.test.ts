import { describe, it, expect } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { listAllObjects, purgeUserPrefix } from '@/lib/account/storage';
import { purgeUserContent, deleteAccount, USER_BUCKETS } from '@/lib/account/purge';
interface FakeStorageOptions {
    objects: string[];
    failListFor?: string;
    failRemove?: boolean;
}
function makeStorage(buckets: Record<string, FakeStorageOptions>) {
    const removed: string[] = [];
    const from = (bucket: string) => {
        const opts = buckets[bucket] ?? { objects: [] };
        return {
            async list(prefix: string, { limit = 100, offset = 0 } = {}) {
                if (opts.failListFor === prefix) {
                    return { data: null, error: { message: 'listing blew up' } };
                }
                const children = new Map<string, boolean>();
                for (const key of opts.objects) {
                    if (!key.startsWith(`${prefix}/`))
                        continue;
                    const rest = key.slice(prefix.length + 1);
                    const slash = rest.indexOf('/');
                    if (slash === -1)
                        children.set(rest, false);
                    else
                        children.set(rest.slice(0, slash), true);
                }
                const rows = [...children.entries()]
                    .sort(([a], [b]) => a.localeCompare(b))
                    .map(([name, isFolder]) => ({ name, id: isFolder ? null : `id-${name}` }));
                return { data: rows.slice(offset, offset + limit), error: null };
            },
            async remove(paths: string[]) {
                if (opts.failRemove) {
                    return { data: null, error: { message: 'remove blew up' } };
                }
                removed.push(...paths);
                return { data: paths.map(p => ({ name: p })), error: null };
            },
        };
    };
    const storage = { from };
    return { storage, removed, client: { storage } as unknown as SupabaseClient };
}
const USER = 'user-1';
describe('listAllObjects', () => {
    it('descends into folders instead of returning them as files', async () => {
        const { client } = makeStorage({
            submissions: {
                objects: [
                    `${USER}/assignment-a/essay.txt`,
                    `${USER}/assignment-a/notes.txt`,
                    `${USER}/assignment-b/code.py`,
                ],
            },
        });
        const { paths, error } = await listAllObjects(client, 'submissions', USER);
        expect(error).toBeNull();
        expect(paths.sort()).toEqual([
            `${USER}/assignment-a/essay.txt`,
            `${USER}/assignment-a/notes.txt`,
            `${USER}/assignment-b/code.py`,
        ]);
    });
    it('pages past the first 1000 entries', async () => {
        const objects = Array.from({ length: 2500 }, (_, i) => `${USER}/file-${i}.pdf`);
        const { client } = makeStorage({ materials: { objects } });
        const { paths } = await listAllObjects(client, 'materials', USER);
        expect(paths).toHaveLength(2500);
    });
    it('reports a listing failure instead of returning a short list', async () => {
        const { client } = makeStorage({
            materials: { objects: [`${USER}/a.pdf`], failListFor: USER },
        });
        const { paths, error } = await listAllObjects(client, 'materials', USER);
        expect(error).toMatch(/listing blew up/);
        expect(paths).toEqual([]);
    });
    it('does not touch another user\'s files', async () => {
        const { client } = makeStorage({
            materials: { objects: [`${USER}/mine.pdf`, 'user-2/theirs.pdf'] },
        });
        const { paths } = await listAllObjects(client, 'materials', USER);
        expect(paths).toEqual([`${USER}/mine.pdf`]);
    });
});
describe('purgeUserPrefix', () => {
    it('removes everything it found, in batches', async () => {
        const objects = Array.from({ length: 1200 }, (_, i) => `${USER}/f${i}.pdf`);
        const { client, removed } = makeStorage({ materials: { objects } });
        const result = await purgeUserPrefix(client, 'materials', USER);
        expect(result.found).toBe(1200);
        expect(result.removed).toBe(1200);
        expect(removed).toHaveLength(1200);
        expect(result.errors).toEqual([]);
    });
    it('records a removal failure rather than claiming success', async () => {
        const { client } = makeStorage({
            materials: { objects: [`${USER}/a.pdf`], failRemove: true },
        });
        const result = await purgeUserPrefix(client, 'materials', USER);
        expect(result.found).toBe(1);
        expect(result.removed).toBe(0);
        expect(result.errors[0]).toMatch(/remove blew up/);
    });
});
function makeDb(options: {
    failTable?: string;
    courses?: {
        id: string;
    }[];
} = {}) {
    const calls: {
        table: string;
        column: string;
        value: unknown;
    }[] = [];
    const from = (table: string) => {
        const builder = {
            _column: '',
            _value: undefined as unknown,
            select(_cols: string) {
                if (table === 'courses' && this._column === '') {
                    return {
                        eq: async () => ({ data: options.courses ?? [], error: null }),
                    };
                }
                calls.push({ table, column: this._column, value: this._value });
                if (options.failTable === table) {
                    return Promise.resolve({ data: null, error: { message: 'delete refused' } });
                }
                return Promise.resolve({ data: [{ id: 'row-1' }], error: null });
            },
            delete() {
                return this;
            },
            eq(column: string, value: unknown) {
                this._column = column;
                this._value = value;
                return this;
            },
            in(column: string, values: unknown[]) {
                this._column = column;
                this._value = values;
                return this;
            },
        };
        return builder;
    };
    return { from, calls };
}
function makeAdmin(db: ReturnType<typeof makeDb>, storage: {
    from: (b: string) => unknown;
}, deleteUserError: string | null = null) {
    const deletedUsers: string[] = [];
    return {
        client: {
            from: db.from,
            storage,
            auth: {
                admin: {
                    async deleteUser(id: string) {
                        if (deleteUserError)
                            return { data: null, error: { message: deleteUserError } };
                        deletedUsers.push(id);
                        return { data: {}, error: null };
                    },
                },
            },
        } as unknown as SupabaseClient,
        deletedUsers,
    };
}
describe('purgeUserContent', () => {
    it('clears all three buckets, not just materials', async () => {
        const { storage, removed } = makeStorage({
            materials: { objects: [`${USER}/a.pdf`] },
            submissions: { objects: [`${USER}/assign/b.txt`] },
            'feedback-screenshots': { objects: [`${USER}/123.png`] },
        });
        const db = makeDb();
        const { client } = makeAdmin(db, storage);
        const report = await purgeUserContent(client, USER);
        expect(USER_BUCKETS).toEqual(['materials', 'submissions', 'feedback-screenshots']);
        expect(removed.sort()).toEqual([
            `${USER}/123.png`,
            `${USER}/a.pdf`,
            `${USER}/assign/b.txt`,
        ]);
        expect(report.ok).toBe(true);
    });
    it('deletes from the tables RLS would have hidden', async () => {
        const { storage } = makeStorage({});
        const db = makeDb();
        const { client } = makeAdmin(db, storage);
        await purgeUserContent(client, USER);
        const tables = db.calls.map(c => c.table);
        expect(tables).toContain('ai_interaction_logs');
        expect(tables).toContain('feedback');
    });
    it('scopes every table delete to the one user', async () => {
        const { storage } = makeStorage({});
        const db = makeDb({ courses: [{ id: 'c1' }] });
        const { client } = makeAdmin(db, storage);
        await purgeUserContent(client, USER);
        for (const call of db.calls) {
            if (call.table === 'material_embeddings') {
                expect(call.column).toBe('course_id');
            }
            else {
                expect(call.column).toBe('user_id');
                expect(call.value).toBe(USER);
            }
        }
    });
    it('reports a table that refused the delete', async () => {
        const { storage } = makeStorage({});
        const db = makeDb({ failTable: 'notifications' });
        const { client } = makeAdmin(db, storage);
        const report = await purgeUserContent(client, USER);
        expect(report.ok).toBe(false);
        expect(report.errors.some(e => e.includes('notifications'))).toBe(true);
    });
});
describe('deleteAccount', () => {
    it('deletes the auth user once the content is gone', async () => {
        const { storage } = makeStorage({ materials: { objects: [`${USER}/a.pdf`] } });
        const db = makeDb();
        const { client, deletedUsers } = makeAdmin(db, storage);
        const report = await deleteAccount(client, USER);
        expect(report.accountDeleted).toBe(true);
        expect(deletedUsers).toEqual([USER]);
    });
    it('leaves the account alone when the files could not be removed', async () => {
        const { storage } = makeStorage({
            materials: { objects: [`${USER}/a.pdf`], failRemove: true },
        });
        const db = makeDb();
        const { client, deletedUsers } = makeAdmin(db, storage);
        const report = await deleteAccount(client, USER);
        expect(report.accountDeleted).toBe(false);
        expect(deletedUsers).toEqual([]);
        expect(report.errors.some(e => e.includes('Account not deleted'))).toBe(true);
    });
    it('reports a failure to delete the auth user', async () => {
        const { storage } = makeStorage({});
        const db = makeDb();
        const { client } = makeAdmin(db, storage, 'user is referenced by storage.objects');
        const report = await deleteAccount(client, USER);
        expect(report.ok).toBe(false);
        expect(report.accountDeleted).toBe(false);
        expect(report.errors.some(e => e.includes('storage.objects'))).toBe(true);
    });
});
