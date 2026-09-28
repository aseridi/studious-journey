import { NextResponse } from 'next/server';
import { isAdminEmail } from '@/lib/admin';
import { createClient, createAdminClient } from '@/lib/supabase/server';
import { refFromUrl, refFromKey, roleFromKey, compare, describeKey } from '@/lib/supabase/project-ref';
export async function GET() {
    try {
        const supabase = await createClient();
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        if (!isAdminEmail(user.email)) {
            return NextResponse.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
        }
        const urlRef = refFromUrl(process.env.NEXT_PUBLIC_SUPABASE_URL);
        const anonRef = refFromKey(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
        const serviceRef = refFromKey(process.env.SUPABASE_SERVICE_ROLE_KEY);
        const problems: string[] = [];
        const serviceShape = describeKey(process.env.SUPABASE_SERVICE_ROLE_KEY);
        if (serviceShape.looksMasked) {
            problems.push('SUPABASE_SERVICE_ROLE_KEY contains bullet or asterisk characters. That is the ' +
                'masked form the dashboard displays — use the copy button rather than selecting ' +
                'the visible text.');
        }
        if (serviceShape.hasWhitespace) {
            problems.push('SUPABASE_SERVICE_ROLE_KEY has leading, trailing or embedded whitespace.');
        }
        if (serviceShape.format === 'new-publishable') {
            problems.push('SUPABASE_SERVICE_ROLE_KEY holds a publishable key. It needs the secret one.');
        }
        const anonVerdict = compare(urlRef, anonRef);
        const serviceVerdict = compare(urlRef, serviceRef);
        const serviceRole = roleFromKey(process.env.SUPABASE_SERVICE_ROLE_KEY);
        if (serviceVerdict === 'mismatch') {
            problems.push(`SUPABASE_SERVICE_ROLE_KEY belongs to project "${serviceRef.ref}" but ` +
                `NEXT_PUBLIC_SUPABASE_URL points at "${urlRef.ref}". Every admin call will ` +
                `fail with "Invalid API key". The URL is baked in at build time and the key ` +
                `is read at run time, so fixing the variable is not enough on its own — ` +
                `redeploy this context afterwards.`);
        }
        if (anonVerdict === 'mismatch') {
            problems.push(`NEXT_PUBLIC_SUPABASE_ANON_KEY belongs to project "${anonRef.ref}" but the ` +
                `URL points at "${urlRef.ref}". Signing in will fail.`);
        }
        if (serviceRole && serviceRole !== 'service_role') {
            problems.push(`SUPABASE_SERVICE_ROLE_KEY carries role "${serviceRole}", not "service_role". ` +
                `It looks like the anon key was pasted into the wrong variable.`);
        }
        if (serviceVerdict === 'missing') {
            problems.push('SUPABASE_SERVICE_ROLE_KEY is not set in this context.');
        }
        let probe: {
            ok: boolean;
            error: string | null;
        };
        try {
            const admin = createAdminClient();
            const { error } = await admin.auth.admin.listUsers({ page: 1, perPage: 1 });
            probe = { ok: !error, error: error?.message ?? null };
        }
        catch (e) {
            probe = { ok: false, error: e instanceof Error ? e.message : String(e) };
        }
        if (!probe.ok) {
            problems.push(`The service role key was rejected by ${urlRef.ref ?? 'this project'}: ` +
                `"${probe.error}". This is the same failure the admin invite form hits.`);
        }
        return NextResponse.json({
            context: process.env.CONTEXT ?? null,
            environment: process.env.NEXT_PUBLIC_ENVIRONMENT ?? null,
            project: {
                fromUrl: urlRef.ref,
                fromAnonKey: anonRef.ref,
                fromServiceKey: serviceRef.ref,
            },
            serviceKeyShape: serviceShape,
            verdict: {
                anonKey: anonVerdict,
                serviceKey: serviceVerdict,
                serviceKeyRole: serviceRole,
            },
            anonKeyWorks: true,
            serviceKeyWorks: probe.ok,
            serviceKeyError: probe.error,
            ok: problems.length === 0 && probe.ok,
            problems,
        });
    }
    catch (error) {
        console.error('env-check error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
