import { NextRequest, NextResponse } from 'next/server';
import { isAdminEmail } from '@/lib/admin';
import { APP_URL } from '@/lib/config';
import { createClient, createAdminClient } from '@/lib/supabase/server';
export async function POST(request: NextRequest) {
    try {
        const supabase = await createClient();
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        if (!isAdminEmail(user.email)) {
            return NextResponse.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
        }
        const { email, fullName } = await request.json();
        if (!email || !fullName) {
            return NextResponse.json({ error: 'Email and full name are required' }, { status: 400 });
        }
        const adminClient = createAdminClient();
        const tempPassword = crypto.randomUUID().slice(0, 16) + 'A1!';
        const { data: newUser, error: createError } = await adminClient.auth.admin.createUser({
            email,
            password: tempPassword,
            email_confirm: true,
            user_metadata: {
                full_name: fullName,
            },
        });
        if (createError) {
            if (createError.message.includes('already been registered')) {
                return NextResponse.json({ error: 'A user with this email already exists' }, { status: 409 });
            }
            console.error('Error creating user:', createError);
            return NextResponse.json({ error: createError.message }, { status: 500 });
        }
        const { data: linkData, error: linkError } = await adminClient.auth.admin.generateLink({
            type: 'recovery',
            email,
            options: {
                redirectTo: `${APP_URL || request.nextUrl.origin}/auth/callback?type=recovery`,
            },
        });
        if (linkError) {
            console.error('Error generating recovery link:', linkError);
            return NextResponse.json({
                success: true,
                user: { id: newUser.user.id, email, fullName },
                setupLink: null,
                warning: 'Account created, but the setup link could not be generated. Ask the student to ' +
                    'use "Forgot password" on the login page instead.',
            });
        }
        return NextResponse.json({
            success: true,
            user: { id: newUser.user.id, email, fullName },
            setupLink: linkData.properties?.action_link ?? null,
            message: 'Account created. Send the student the link below so they can set a password. ' +
                'No email was sent.',
        });
    }
    catch (error) {
        console.error('Admin create user error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
