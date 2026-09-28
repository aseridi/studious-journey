import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { handleClearData } from '@/lib/api/handlers/delete-account';
export async function POST() {
    try {
        const supabase = await createClient();
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        return await handleClearData(user.id);
    }
    catch (error) {
        console.error('Error clearing data:', error);
        return NextResponse.json({ error: 'Failed to clear data' }, { status: 500 });
    }
}
