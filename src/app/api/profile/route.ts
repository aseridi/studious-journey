import { NextRequest, NextResponse } from 'next/server';
import type { ProfileUpdate } from '@/types/database';
import { createClient } from '@/lib/supabase/server';
import { profileUpdateSchema, semesterSetupSchema } from '@/lib/validations/profile';
export const dynamic = 'force-dynamic';
export async function GET() {
    try {
        const supabase = await createClient();
        const { data: { user }, error: authError, } = await supabase.auth.getUser();
        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        const { data: profile, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', user.id)
            .single();
        if (error) {
            console.error('Error fetching profile:', error);
            return NextResponse.json({ error: 'Failed to fetch profile' }, { status: 500 });
        }
        return NextResponse.json({ profile });
    }
    catch (error) {
        console.error('Profile GET error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
export async function PUT(request: NextRequest) {
    try {
        const supabase = await createClient();
        const { data: { user }, error: authError, } = await supabase.auth.getUser();
        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        const body = await request.json();
        if (body.semesterStartDate !== undefined) {
            const validationResult = semesterSetupSchema.safeParse(body);
            if (!validationResult.success) {
                return NextResponse.json({ error: 'Validation failed', details: validationResult.error.flatten() }, { status: 400 });
            }
            const { semesterStartDate, currentSemester } = validationResult.data;
            const { data: profile, error } = await supabase
                .from('profiles')
                .update({
                semester_start_date: semesterStartDate,
                current_semester: currentSemester || null,
                updated_at: new Date().toISOString(),
            })
                .eq('id', user.id)
                .select()
                .single();
            if (error) {
                console.error('Error updating semester:', error);
                return NextResponse.json({ error: 'Failed to update semester settings' }, { status: 500 });
            }
            return NextResponse.json({ profile });
        }
        const validationResult = profileUpdateSchema.safeParse(body);
        if (!validationResult.success) {
            return NextResponse.json({ error: 'Validation failed', details: validationResult.error.flatten() }, { status: 400 });
        }
        const data = validationResult.data;
        const updateData: ProfileUpdate = {
            full_name: data.fullName,
            timezone: data.timezone,
            updated_at: new Date().toISOString(),
        };
        if (data.notificationEmail !== undefined) {
            updateData.notification_email = data.notificationEmail || null;
        }
        if (data.notificationPreferences) {
            updateData.notification_preferences = data.notificationPreferences;
        }
        const { data: profile, error } = await supabase
            .from('profiles')
            .update(updateData)
            .eq('id', user.id)
            .select()
            .single();
        if (error) {
            console.error('Error updating profile:', error);
            return NextResponse.json({ error: 'Failed to update profile' }, { status: 500 });
        }
        return NextResponse.json({ profile });
    }
    catch (error) {
        console.error('Profile PUT error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
