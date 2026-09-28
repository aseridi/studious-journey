import { NextResponse } from 'next/server';
import { isAdminEmail } from '@/lib/admin';
import { createClient, createAdminClient } from '@/lib/supabase/server';
import { handleDeleteAccount } from '@/lib/api/handlers/delete-account';
export async function DELETE(request: Request, { params }: {
    params: Promise<{
        id: string;
    }>;
}) {
    try {
        const { id } = await params;
        const supabase = await createClient();
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        if (!isAdminEmail(user.email)) {
            return NextResponse.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
        }
        if (id === user.id) {
            return NextResponse.json({ error: 'Use /api/user/account to delete your own account.' }, { status: 400 });
        }
        const admin = createAdminClient();
        const { data: target, error: lookupError } = await admin.auth.admin.getUserById(id);
        if (lookupError || !target?.user) {
            return NextResponse.json({ error: 'User not found' }, { status: 404 });
        }
        return await handleDeleteAccount(request, id, target.user.email ?? null);
    }
    catch (error) {
        console.error('Admin delete user error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
