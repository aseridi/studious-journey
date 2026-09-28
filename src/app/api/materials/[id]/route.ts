import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { materialSchema } from '@/lib/validations/material';
export async function GET(request: NextRequest, { params }: {
    params: Promise<{
        id: string;
    }>;
}) {
    try {
        const { id } = await params;
        const supabase = await createClient();
        const { data: { user }, error: authError, } = await supabase.auth.getUser();
        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        const { data: material, error } = await supabase
            .from('materials')
            .select(`
        *,
        course:courses(id, name, color, code, professor)
      `)
            .eq('id', id)
            .eq('user_id', user.id)
            .single();
        if (error) {
            if (error.code === 'PGRST116') {
                return NextResponse.json({ error: 'Material not found' }, { status: 404 });
            }
            console.error('Error fetching material:', error);
            return NextResponse.json({ error: 'Failed to fetch material' }, { status: 500 });
        }
        return NextResponse.json({ material });
    }
    catch (error) {
        console.error('Material GET error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
export async function PUT(request: NextRequest, { params }: {
    params: Promise<{
        id: string;
    }>;
}) {
    try {
        const { id } = await params;
        const supabase = await createClient();
        const { data: { user }, error: authError, } = await supabase.auth.getUser();
        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        const { data: existing, error: fetchError } = await supabase
            .from('materials')
            .select('id')
            .eq('id', id)
            .eq('user_id', user.id)
            .single();
        if (fetchError || !existing) {
            return NextResponse.json({ error: 'Material not found' }, { status: 404 });
        }
        const body = await request.json();
        const validationResult = materialSchema.safeParse(body);
        if (!validationResult.success) {
            return NextResponse.json({ error: 'Validation failed', details: validationResult.error.flatten() }, { status: 400 });
        }
        const data = validationResult.data;
        const { data: course, error: courseError } = await supabase
            .from('courses')
            .select('id')
            .eq('id', data.courseId)
            .eq('user_id', user.id)
            .single();
        if (courseError || !course) {
            return NextResponse.json({ error: 'Course not found' }, { status: 404 });
        }
        const materialData = {
            course_id: data.courseId,
            title: data.title,
            material_type: data.type,
            raw_text: data.content || null,
            source_url: data.sourceUrl || null,
        };
        const { data: material, error } = await supabase
            .from('materials')
            .update(materialData)
            .eq('id', id)
            .select(`
        *,
        course:courses(id, name, color, code)
      `)
            .single();
        if (error) {
            console.error('Error updating material:', error);
            return NextResponse.json({ error: 'Failed to update material' }, { status: 500 });
        }
        return NextResponse.json({ material });
    }
    catch (error) {
        console.error('Material PUT error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
export async function DELETE(request: NextRequest, { params }: {
    params: Promise<{
        id: string;
    }>;
}) {
    try {
        const { id } = await params;
        const supabase = await createClient();
        const { data: { user }, error: authError, } = await supabase.auth.getUser();
        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        const { data: material } = await supabase
            .from('materials')
            .select('file_path')
            .eq('id', id)
            .eq('user_id', user.id)
            .single();
        if (material?.file_path) {
            await supabase.storage.from('materials').remove([material.file_path]);
        }
        const { error } = await supabase
            .from('materials')
            .delete()
            .eq('id', id)
            .eq('user_id', user.id);
        if (error) {
            console.error('Error deleting material:', error);
            return NextResponse.json({ error: 'Failed to delete material' }, { status: 500 });
        }
        return NextResponse.json({ success: true });
    }
    catch (error) {
        console.error('Material DELETE error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
