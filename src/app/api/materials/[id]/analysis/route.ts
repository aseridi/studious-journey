import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
export async function GET(request: NextRequest, { params }: {
    params: Promise<{
        id: string;
    }>;
}) {
    try {
        const supabase = await createClient();
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        const { id: materialId } = await params;
        const { data: material, error: materialError } = await supabase
            .from('materials')
            .select('id, title, user_id, has_analysis')
            .eq('id', materialId)
            .eq('user_id', user.id)
            .single();
        if (materialError || !material) {
            return NextResponse.json({ error: 'Material not found' }, { status: 404 });
        }
        const { data: analysis, error: analysisError } = await supabase
            .from('material_analysis')
            .select('*')
            .eq('material_id', materialId)
            .eq('user_id', user.id)
            .single();
        if (analysisError || !analysis) {
            return NextResponse.json({ error: 'No analysis found for this material' }, { status: 404 });
        }
        const extracted = {
            keyConcepts: analysis.key_concepts || [],
            flashcards: analysis.flashcards || [],
            practiceQuestions: analysis.practice_questions || [],
            summary: analysis.summary || '',
            structuredContent: analysis.structured_content || ''
        };
        const countOf = (value: unknown): number => (Array.isArray(value) ? value.length : 0);
        const summary = {
            totalKeyConcepts: countOf(extracted.keyConcepts),
            totalFlashcards: countOf(extracted.flashcards),
            totalPracticeQuestions: countOf(extracted.practiceQuestions),
            hasStructuredContent: !!extracted.structuredContent,
        };
        return NextResponse.json({
            success: true,
            materialId,
            materialTitle: material.title,
            extracted,
            summary,
            createdAt: analysis.created_at,
            updatedAt: analysis.updated_at,
            message: 'Loaded saved analysis'
        });
    }
    catch (error: any) {
        console.error('Analysis retrieval error:', error);
        return NextResponse.json({ error: error.message || 'Failed to retrieve analysis' }, { status: 500 });
    }
}
export async function DELETE(request: NextRequest, { params }: {
    params: Promise<{
        id: string;
    }>;
}) {
    try {
        const supabase = await createClient();
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        const { id: materialId } = await params;
        const { error: deleteError } = await supabase
            .from('material_analysis')
            .delete()
            .eq('material_id', materialId)
            .eq('user_id', user.id);
        if (deleteError) {
            throw new Error(deleteError.message);
        }
        await supabase
            .from('materials')
            .update({ has_analysis: false })
            .eq('id', materialId);
        return NextResponse.json({
            success: true,
            message: 'Analysis deleted successfully'
        });
    }
    catch (error: any) {
        console.error('Analysis deletion error:', error);
        return NextResponse.json({ error: error.message || 'Failed to delete analysis' }, { status: 500 });
    }
}
