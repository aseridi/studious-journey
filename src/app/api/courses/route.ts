import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { courseSchema } from '@/lib/validations/course';
export async function GET(request: NextRequest) {
    try {
        const supabase = await createServerSupabaseClient();
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        const { searchParams } = new URL(request.url);
        const activeOnly = searchParams.get('active') !== 'false';
        let query = supabase
            .from('courses')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false });
        if (activeOnly) {
            query = query.eq('is_active', true);
        }
        const { data, error } = await query;
        if (error) {
            console.error('Error fetching courses:', error);
            return NextResponse.json({ error: 'Failed to fetch courses' }, { status: 500 });
        }
        return NextResponse.json({ courses: data });
    }
    catch (error) {
        console.error('Courses GET error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
export async function POST(request: NextRequest) {
    try {
        const supabase = await createServerSupabaseClient();
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        const body = await request.json();
        const result = courseSchema.safeParse(body);
        if (!result.success) {
            return NextResponse.json({ error: 'Validation failed', details: result.error.flatten() }, { status: 400 });
        }
        const { name, code, professor, description, color, startDate, endDate, schedule } = result.data;
        const { data, error } = await supabase
            .from('courses')
            .insert({
            user_id: user.id,
            name,
            code: code || null,
            professor: professor || null,
            description: description || null,
            color: color || '#3B82F6',
            start_date: startDate || null,
            end_date: endDate || null,
            schedule: schedule || null,
        })
            .select()
            .single();
        if (error) {
            console.error('Error creating course:', error);
            return NextResponse.json({ error: 'Failed to create course' }, { status: 500 });
        }
        await supabase.from('student_context').insert({
            user_id: user.id,
            course_id: data.id,
            current_week: 1,
        });
        return NextResponse.json({ course: data }, { status: 201 });
    }
    catch (error) {
        console.error('Courses POST error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
