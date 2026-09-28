import { NextResponse } from 'next/server';
import { isAdminEmail } from '@/lib/admin';
import { createClient, createAdminClient } from '@/lib/supabase/server';
const PER_PAGE = 200;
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
        const admin = createAdminClient();
        const { data: authList, error: listError } = await admin.auth.admin.listUsers({
            page: 1,
            perPage: PER_PAGE,
        });
        if (listError) {
            console.error('Listing users failed:', listError);
            return NextResponse.json({ error: listError.message }, { status: 500 });
        }
        const { data: profiles } = await admin
            .from('profiles')
            .select('id, full_name, email');
        const byId = new Map((profiles ?? []).map(p => [p.id, p]));
        const users = authList.users.map(u => ({
            id: u.id,
            email: u.email ?? null,
            full_name: byId.get(u.id)?.full_name ?? null,
            created_at: u.created_at,
            last_sign_in_at: u.last_sign_in_at ?? null,
            has_profile: byId.has(u.id),
        }));
        return NextResponse.json({
            users,
            total: users.length,
            truncated: authList.users.length === PER_PAGE,
        });
    }
    catch (error) {
        console.error('Admin users list error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
