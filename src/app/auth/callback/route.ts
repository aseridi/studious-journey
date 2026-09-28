import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
export async function GET(request: NextRequest) {
    const { searchParams, origin } = request.nextUrl;
    const code = searchParams.get('code');
    const type = searchParams.get('type');
    const next = searchParams.get('next') || '/dashboard';
    if (code) {
        const supabase = await createServerSupabaseClient();
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) {
            console.error('Auth callback error:', error);
            return NextResponse.redirect(`${origin}/login?error=${encodeURIComponent(error.message)}`);
        }
        if (type === 'recovery') {
            return NextResponse.redirect(`${origin}/update-password`);
        }
        if (type === 'signup' || type === 'email') {
            return NextResponse.redirect(`${origin}/dashboard?verified=true`);
        }
        return NextResponse.redirect(`${origin}${next}`);
    }
    return NextResponse.redirect(`${origin}/login?error=${encodeURIComponent('Authentication failed. Please try again.')}`);
}
