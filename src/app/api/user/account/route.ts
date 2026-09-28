import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { handleDeleteAccount } from '@/lib/api/handlers/delete-account';
export async function DELETE(request: Request) {
    try {
        const supabase = await createClient();
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        return await handleDeleteAccount(request, user.id, user.email ?? null);
    }
    catch (error) {
        console.error('Delete own account error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
