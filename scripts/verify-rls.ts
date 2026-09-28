import { createClient, SupabaseClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!URL || !ANON || !SERVICE) {
    console.error('Missing env. Need NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY ' +
        'and SUPABASE_SERVICE_ROLE_KEY in .env.local');
    process.exit(1);
}
const admin = createClient(URL, SERVICE, {
    auth: { autoRefreshToken: false, persistSession: false },
});
const stamp = Date.now();
const USER_A = { email: `rls-test-a-${stamp}@example.com`, password: `Test!${stamp}aA` };
const USER_B = { email: `rls-test-b-${stamp}@example.com`, password: `Test!${stamp}bB` };
const ISOLATED_TABLES = [
    'profiles',
    'courses',
    'student_context',
    'materials',
    'material_embeddings',
    'assignments',
    'work_submissions',
    'calendar_events',
    'notifications',
    'chat_sessions',
    'chat_messages',
    'material_analysis',
    'ai_interaction_logs',
    'feedback',
] as const;
const BUCKETS = ['materials', 'submissions', 'feedback-screenshots'] as const;
interface SeedContext {
    userId: string;
    courseId?: string;
    assignmentId?: string;
    materialId?: string;
    sessionId?: string;
}
interface Target {
    table: string;
    owner: 'user_id' | 'id';
    row: (c: SeedContext) => Record<string, unknown> | null;
    update: Record<string, unknown>;
    captures?: keyof SeedContext;
}
const soon = new Date(Date.now() + 86400000).toISOString();
const TARGETS: Target[] = [
    {
        table: 'courses',
        owner: 'user_id',
        captures: 'courseId',
        row: (c) => ({ user_id: c.userId, name: 'RLS Canary Course', code: 'RLS101' }),
        update: { name: 'Renamed by B' },
    },
    {
        table: 'assignments',
        owner: 'user_id',
        captures: 'assignmentId',
        row: (c) => c.courseId
            ? { user_id: c.userId, course_id: c.courseId, title: 'RLS Canary Assignment', due_date: soon }
            : null,
        update: { title: 'Renamed by B' },
    },
    {
        table: 'materials',
        owner: 'user_id',
        captures: 'materialId',
        row: (c) => c.courseId
            ? {
                user_id: c.userId,
                course_id: c.courseId,
                title: 'RLS Canary Material',
                material_type: 'notes',
                raw_text: 'canary',
            }
            : null,
        update: { title: 'Renamed by B' },
    },
    {
        table: 'material_analysis',
        owner: 'user_id',
        row: (c) => (c.materialId ? { user_id: c.userId, material_id: c.materialId, summary: 'canary' } : null),
        update: { summary: 'Rewritten by B' },
    },
    {
        table: 'work_submissions',
        owner: 'user_id',
        row: (c) => c.assignmentId
            ? {
                user_id: c.userId,
                assignment_id: c.assignmentId,
                submission_type: 'text',
                content: 'canary',
            }
            : null,
        update: { content: 'Rewritten by B' },
    },
    {
        table: 'calendar_events',
        owner: 'user_id',
        row: (c) => ({
            user_id: c.userId,
            course_id: c.courseId ?? null,
            title: 'RLS Canary Event',
            event_type: 'class',
            start_time: soon,
        }),
        update: { title: 'Renamed by B' },
    },
    {
        table: 'notifications',
        owner: 'user_id',
        row: (c) => ({
            user_id: c.userId,
            title: 'RLS Canary Notification',
            message: 'canary',
            notification_type: 'reminder',
            channel: 'browser',
            scheduled_for: soon,
        }),
        update: { is_read: true },
    },
    {
        table: 'chat_sessions',
        owner: 'user_id',
        captures: 'sessionId',
        row: (c) => ({ user_id: c.userId, title: 'RLS Canary Session' }),
        update: { title: 'Renamed by B' },
    },
    {
        table: 'chat_messages',
        owner: 'user_id',
        row: (c) => c.sessionId
            ? { user_id: c.userId, session_id: c.sessionId, role: 'user', content: 'canary' }
            : null,
        update: { content: 'Rewritten by B' },
    },
    {
        table: 'student_context',
        owner: 'user_id',
        row: (c) => (c.courseId ? { user_id: c.userId, course_id: c.courseId, learning_style: 'visual' } : null),
        update: { learning_style: 'rewritten-by-b' },
    },
    {
        table: 'feedback',
        owner: 'user_id',
        row: (c) => ({ user_id: c.userId, page_url: '/rls-canary', category: 'feedback', message: 'canary' }),
        update: { message: 'Rewritten by B' },
    },
    {
        table: 'profiles',
        owner: 'id',
        row: () => null,
        update: { full_name: 'Renamed by B' },
    },
];
type Check = {
    label: string;
    state: 'PASS' | 'LEAK' | 'SKIP' | 'WARN';
    how: string;
};
const RLS_VIOLATION = '42501';
async function createUser(creds: {
    email: string;
    password: string;
}): Promise<string> {
    const { data, error } = await admin.auth.admin.createUser({
        email: creds.email,
        password: creds.password,
        email_confirm: true,
    });
    if (error || !data.user)
        throw new Error(`createUser failed: ${error?.message}`);
    return data.user.id;
}
async function signIn(creds: {
    email: string;
    password: string;
}): Promise<SupabaseClient> {
    const client = createClient(URL!, ANON!, {
        auth: { autoRefreshToken: false, persistSession: false },
    });
    const { error } = await client.auth.signInWithPassword(creds);
    if (error)
        throw new Error(`signIn failed: ${error.message}`);
    return client;
}
async function seedUserA(userIdA: string): Promise<{
    seeded: Set<string>;
    problems: string[];
    ctx: SeedContext;
}> {
    const seeded = new Set<string>();
    const problems: string[] = [];
    const ctx: SeedContext = { userId: userIdA };
    const { error: profileErr } = await admin
        .from('profiles')
        .upsert({ id: userIdA, email: USER_A.email });
    if (profileErr)
        problems.push(`profiles: ${profileErr.message}`);
    else
        seeded.add('profiles');
    for (const t of TARGETS) {
        if (t.table === 'profiles')
            continue;
        const row = t.row(ctx);
        if (!row) {
            problems.push(`${t.table}: prerequisite row missing, not seeded`);
            continue;
        }
        const { data, error } = await admin.from(t.table).insert(row).select('id').single();
        if (error) {
            problems.push(`${t.table}: ${error.message}`);
            continue;
        }
        seeded.add(t.table);
        if (t.captures)
            ctx[t.captures] = data.id as string;
    }
    return { seeded, problems, ctx };
}
function report(title: string, checks: Check[]): number {
    console.log(`\n${title}\n`);
    const pad = Math.max(...checks.map((c) => c.label.length));
    let failures = 0;
    for (const c of checks) {
        if (c.state === 'LEAK')
            failures++;
        console.log(`  [${c.state}] ${c.label.padEnd(pad)}  ${c.how}`);
    }
    return failures;
}
async function main(): Promise<void> {
    console.log('Creating two throwaway users...');
    const idA = await createUser(USER_A);
    const idB = await createUser(USER_B);
    let failures = 0;
    let skipped = 0;
    let warnings = 0;
    try {
        const { seeded, problems, ctx } = await seedUserA(idA);
        console.log(`Seeded ${seeded.size} table(s) for user A (${idA.slice(0, 8)}...)`);
        for (const p of problems)
            console.log(`  note: ${p}`);
        const asB = await signIn(USER_B);
        console.log(`\nActing as user B (${idB.slice(0, 8)}...) through the anon key.`);
        const reads: Check[] = [];
        for (const table of ISOLATED_TABLES) {
            const { data, error } = await asB.from(table).select('*').limit(100);
            if (error) {
                reads.push({ label: table, state: 'PASS', how: `blocked (${error.code ?? 'error'})` });
                continue;
            }
            const foreign = (data ?? []).filter((row: Record<string, unknown>) => 'user_id' in row ? row.user_id !== idB : 'id' in row ? row.id !== idB : true);
            reads.push({
                label: table,
                state: foreign.length === 0 ? 'PASS' : 'LEAK',
                how: foreign.length === 0 ? 'no foreign rows' : `${foreign.length} of A's row(s) visible`,
            });
        }
        failures += report("Reading user A's data:", reads);
        const storage: Check[] = [];
        for (const bucket of BUCKETS) {
            const { data: files, error } = await asB.storage.from(bucket).list(idA);
            if (error) {
                storage.push({ label: bucket, state: 'PASS', how: `blocked (${error.message})` });
            }
            else if (files && files.length > 0) {
                storage.push({ label: bucket, state: 'LEAK', how: `${files.length} of A's file(s) listable` });
            }
            else {
                storage.push({ label: bucket, state: 'PASS', how: "A's folder not listable" });
            }
        }
        failures += report("Listing user A's storage folders:", storage);
        const inserts: Check[] = [];
        const intruded: {
            table: string;
            id: string;
        }[] = [];
        for (const t of TARGETS) {
            const row = t.row(ctx);
            if (!row) {
                skipped++;
                inserts.push({
                    label: t.table,
                    state: 'SKIP',
                    how: t.table === 'profiles'
                        ? 'row is created by the signup trigger — nothing to insert'
                        : 'row could not be built: A was never seeded a parent row',
                });
                continue;
            }
            const { data, error } = await asB.from(t.table).insert(row).select('id');
            if (!error) {
                for (const r of data ?? [])
                    intruded.push({ table: t.table, id: (r as {
                            id: string;
                        }).id });
                inserts.push({ label: t.table, state: 'LEAK', how: 'ROW WAS CREATED for A' });
            }
            else if (error.code === RLS_VIOLATION) {
                inserts.push({ label: t.table, state: 'PASS', how: 'refused by policy (42501)' });
            }
            else {
                skipped++;
                inserts.push({
                    label: t.table,
                    state: 'SKIP',
                    how: `rejected at ${error.code ?? 'unknown'}, not by RLS — inconclusive`,
                });
            }
        }
        failures += report("Inserting rows owned by user A:", inserts);
        const updates: Check[] = [];
        for (const t of TARGETS) {
            if (!seeded.has(t.table)) {
                skipped++;
                updates.push({ label: t.table, state: 'SKIP', how: 'A has no row here — nothing to prove' });
                continue;
            }
            const { data, error } = await asB
                .from(t.table)
                .update(t.update)
                .eq(t.owner, idA)
                .select('id');
            const changed = data?.length ?? 0;
            updates.push({
                label: t.table,
                state: error || changed === 0 ? 'PASS' : 'LEAK',
                how: error ? `refused (${error.code ?? 'error'})` : changed === 0 ? 'no rows matched' : `${changed} row(s) CHANGED`,
            });
        }
        failures += report("Editing user A's rows:", updates);
        const deletes: Check[] = [];
        for (const t of TARGETS) {
            if (!seeded.has(t.table)) {
                skipped++;
                deletes.push({ label: t.table, state: 'SKIP', how: 'A has no row here — nothing to prove' });
                continue;
            }
            const { data, error } = await asB.from(t.table).delete().eq(t.owner, idA).select('id');
            const gone = data?.length ?? 0;
            deletes.push({
                label: t.table,
                state: error || gone === 0 ? 'PASS' : 'LEAK',
                how: error ? `refused (${error.code ?? 'error'})` : gone === 0 ? 'no rows matched' : `${gone} row(s) DELETED`,
            });
        }
        failures += report("Deleting user A's rows:", deletes);
        const survived: Check[] = [];
        for (const t of TARGETS) {
            if (!seeded.has(t.table))
                continue;
            const { count, error } = await admin
                .from(t.table)
                .select('id', { count: 'exact', head: true })
                .eq(t.owner, idA);
            if (error) {
                survived.push({ label: t.table, state: 'LEAK', how: `could not verify: ${error.message}` });
                continue;
            }
            const ok = count === 1;
            survived.push({
                label: t.table,
                state: ok ? 'PASS' : 'LEAK',
                how: ok ? "1 row, still A's" : `expected 1 row, found ${count}`,
            });
        }
        failures += report("Checking A's data directly, as service role:", survived);
        console.log('\nReferencing A\'s rows from rows owned by B:\n');
        const crossRefs: Check[] = [];
        for (const t of TARGETS) {
            const bare = t.row({ userId: idB });
            const linked = t.row({ ...ctx, userId: idB });
            if (!linked || JSON.stringify(bare) === JSON.stringify(linked))
                continue;
            const { data, error } = await asB.from(t.table).insert(linked).select('id');
            if (error) {
                const byPolicy = error.code === RLS_VIOLATION;
                if (!byPolicy)
                    skipped++;
                crossRefs.push({
                    label: t.table,
                    state: byPolicy ? 'PASS' : 'SKIP',
                    how: byPolicy
                        ? 'refused by policy (42501)'
                        : `rejected at ${error.code ?? 'unknown'}, not by RLS — inconclusive`,
                });
            }
            else {
                warnings++;
                for (const r of data ?? [])
                    intruded.push({ table: t.table, id: (r as {
                            id: string;
                        }).id });
                crossRefs.push({
                    label: t.table,
                    state: 'WARN',
                    how: "B's row now references A's data",
                });
            }
        }
        if (crossRefs.length === 0) {
            console.log('  (no table in this list carries a reference worth testing)');
        }
        else {
            const crossPad = Math.max(...crossRefs.map((c) => c.label.length));
            for (const c of crossRefs) {
                console.log(`  [${c.state}] ${c.label.padEnd(crossPad)}  ${c.how}`);
            }
        }
        if (intruded.length > 0) {
            console.log('\nRemoving rows user B managed to create:');
            for (const r of intruded) {
                await admin.from(r.table).delete().eq('id', r.id);
                console.log(`  removed ${r.table}/${r.id}`);
            }
        }
    }
    finally {
        console.log('\nCleaning up test users...');
        await admin.auth.admin.deleteUser(idA).catch(() => { });
        await admin.auth.admin.deleteUser(idB).catch(() => { });
    }
    if (failures > 0) {
        console.error(`\n${failures} isolation failure(s). Do not open signup until these are zero.`);
        process.exit(1);
    }
    if (warnings > 0) {
        console.log(`\n${warnings} table(s) let user B create a row pointing at user A's data.` +
            ' Not a policy failure — no policy here looks at foreign keys — but worth' +
            ' a decision rather than a discovery.');
    }
    console.log('\nNo isolation failures.' +
        (skipped > 0
            ? ` ${skipped} check(s) skipped — see the reason on each. A skip is a` +
                ' check that could not be made, deliberately not counted as one that passed.'
            : ''));
}
main().catch((err) => {
    console.error('\nVerification aborted:', err instanceof Error ? err.message : err);
    process.exit(1);
});
