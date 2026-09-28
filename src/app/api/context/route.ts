import { NextRequest, NextResponse } from 'next/server';
import type { StudentContextUpdate } from '@/types/database';
import { createClient } from '@/lib/supabase/server';
import { studentContextUpdateSchema, calculateCurrentWeek } from '@/lib/validations/profile';
export const dynamic = 'force-dynamic';
export async function GET(request: NextRequest) {
    try {
        const supabase = await createClient();
        const { data: { user }, error: authError, } = await supabase.auth.getUser();
        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        const { searchParams } = new URL(request.url);
        const courseId = searchParams.get('courseId');
        let query = supabase
            .from('student_context')
            .select('*')
            .eq('user_id', user.id);
        if (courseId) {
            query = query.eq('course_id', courseId);
        }
        else {
            query = query.is('course_id', null);
        }
        const { data: context, error } = await query.single();
        if (error && error.code !== 'PGRST116') {
            console.error('Error fetching context:', error);
            return NextResponse.json({ error: 'Failed to fetch context' }, { status: 500 });
        }
        if (!context) {
            const { data: newContext, error: createError } = await supabase
                .from('student_context')
                .insert({
                user_id: user.id,
                course_id: courseId || null,
                current_week: 1,
                struggle_areas: [],
                strength_areas: [],
                preferred_explanation_depth: 'moderate',
                recent_topics_studied: [],
                total_study_hours: 0,
            })
                .select()
                .single();
            if (createError) {
                console.error('Error creating context:', createError);
                return NextResponse.json({ error: 'Failed to create context' }, { status: 500 });
            }
            return NextResponse.json({ context: newContext });
        }
        const { data: profile } = await supabase
            .from('profiles')
            .select('semester_start_date')
            .eq('id', user.id)
            .single();
        if (profile?.semester_start_date) {
            const calculatedWeek = calculateCurrentWeek(profile.semester_start_date);
            if (calculatedWeek !== context.current_week) {
                await supabase
                    .from('student_context')
                    .update({ current_week: calculatedWeek })
                    .eq('id', context.id);
                context.current_week = calculatedWeek;
            }
        }
        return NextResponse.json({ context });
    }
    catch (error) {
        console.error('Context GET error:', error);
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
        const { courseId, ...updateFields } = body;
        const validationResult = studentContextUpdateSchema.safeParse(updateFields);
        if (!validationResult.success) {
            return NextResponse.json({ error: 'Validation failed', details: validationResult.error.flatten() }, { status: 400 });
        }
        const data = validationResult.data;
        const updateData: StudentContextUpdate = {
            updated_at: new Date().toISOString(),
        };
        if (data.learningStyle !== undefined) {
            updateData.learning_style = data.learningStyle;
        }
        if (data.preferredExplanationDepth !== undefined) {
            updateData.preferred_explanation_depth = data.preferredExplanationDepth;
        }
        if (data.struggleAreas !== undefined) {
            updateData.struggle_areas = data.struggleAreas;
        }
        if (data.strengthAreas !== undefined) {
            updateData.strength_areas = data.strengthAreas;
        }
        if (data.personalGoals !== undefined) {
            updateData.personal_goals = data.personalGoals;
        }
        if (data.instructorNotes !== undefined) {
            updateData.instructor_notes = data.instructorNotes;
        }
        let query = supabase
            .from('student_context')
            .select('id')
            .eq('user_id', user.id);
        if (courseId) {
            query = query.eq('course_id', courseId);
        }
        else {
            query = query.is('course_id', null);
        }
        const { data: existingContext } = await query.single();
        let context;
        if (existingContext) {
            const { data: updated, error } = await supabase
                .from('student_context')
                .update(updateData)
                .eq('id', existingContext.id)
                .select()
                .single();
            if (error) {
                console.error('Error updating context:', error);
                return NextResponse.json({ error: 'Failed to update context' }, { status: 500 });
            }
            context = updated;
        }
        else {
            const { data: created, error } = await supabase
                .from('student_context')
                .insert({
                user_id: user.id,
                course_id: courseId || null,
                current_week: 1,
                struggle_areas: data.struggleAreas || [],
                strength_areas: data.strengthAreas || [],
                learning_style: data.learningStyle || null,
                preferred_explanation_depth: data.preferredExplanationDepth || 'moderate',
                recent_topics_studied: [],
                total_study_hours: 0,
                personal_goals: data.personalGoals || null,
                instructor_notes: data.instructorNotes || null,
            })
                .select()
                .single();
            if (error) {
                console.error('Error creating context:', error);
                return NextResponse.json({ error: 'Failed to create context' }, { status: 500 });
            }
            context = created;
        }
        return NextResponse.json({ context });
    }
    catch (error) {
        console.error('Context PUT error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
