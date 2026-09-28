import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
export async function GET(request: NextRequest) {
    try {
        const supabase = await createClient();
        const { data: { user }, error: authError, } = await supabase.auth.getUser();
        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        const { searchParams } = new URL(request.url);
        const courseId = searchParams.get('courseId');
        const type = searchParams.get('type');
        const search = searchParams.get('search');
        const limit = parseInt(searchParams.get('limit') || '50');
        const offset = parseInt(searchParams.get('offset') || '0');
        let query = supabase
            .from('materials')
            .select(`
        *,
        course:courses(id, name, color, code)
      `, { count: 'exact' })
            .eq('user_id', user.id)
            .order('created_at', { ascending: false });
        if (courseId) {
            query = query.eq('course_id', courseId);
        }
        if (type) {
            query = query.eq('material_type', type);
        }
        if (search) {
            query = query.or(`title.ilike.%${search}%,raw_text.ilike.%${search}%`);
        }
        query = query.range(offset, offset + limit - 1);
        const { data: materials, error, count } = await query;
        if (error) {
            console.error('Error fetching materials:', error);
            return NextResponse.json({ error: 'Failed to fetch materials' }, { status: 500 });
        }
        return NextResponse.json({
            materials,
            total: count,
            limit,
            offset,
        });
    }
    catch (error) {
        console.error('Materials GET error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
