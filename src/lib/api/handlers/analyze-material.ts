import { NextRequest, NextResponse } from 'next/server';
import type { AuthedRequest } from '@/lib/auth/getUser';
import type { Json } from '@/types/database';
import { analyzeMaterialDocument, ExtractedMaterialData } from '@/lib/ai/gemini';
import { processFileForVision, isSupportedFileType } from '@/lib/files/processor';
export async function handleAnalyzeMaterial(request: Request, auth: AuthedRequest): Promise<Response> {
    const { user, supabase } = auth;
    try {
        const body = await request.json();
        const { materialId } = body;
        if (!materialId) {
            return NextResponse.json({ error: 'materialId is required' }, { status: 400 });
        }
        const { data: material, error: materialError } = await supabase
            .from('materials')
            .select('*')
            .eq('id', materialId)
            .eq('user_id', user.id)
            .single();
        if (materialError || !material) {
            return NextResponse.json({ error: 'Material not found' }, { status: 404 });
        }
        if (!material.mime_type || !isSupportedFileType(material.mime_type)) {
            return NextResponse.json({ error: `Unsupported file type: ${material.mime_type}. Supported: PDF, Images, Word docs, Text files` }, { status: 400 });
        }
        const { data: fileData, error: downloadError } = await supabase.storage
            .from('materials')
            .download(material.file_path ?? '');
        if (downloadError || !fileData) {
            console.error('File download error:', downloadError);
            return NextResponse.json({ error: 'Failed to download file from storage' }, { status: 500 });
        }
        const fileBuffer = Buffer.from(await fileData.arrayBuffer());
        const { buffer: processedBuffer, mimeType: processedMimeType } = await processFileForVision(fileBuffer, material.mime_type);
        const extracted: ExtractedMaterialData = await analyzeMaterialDocument(processedBuffer, processedMimeType, material.title);
        const { error: saveError } = await supabase
            .from('material_analysis')
            .upsert({
            material_id: materialId,
            user_id: user.id,
            key_concepts: extracted.keyConcepts as unknown as Json,
            flashcards: extracted.flashcards as unknown as Json,
            practice_questions: extracted.practiceQuestions as unknown as Json,
            summary: extracted.summary,
            structured_content: extracted.structuredContent,
            analysis_version: '1.0',
            updated_at: new Date().toISOString()
        }, {
            onConflict: 'material_id'
        });
        if (saveError) {
            console.error('Error saving analysis:', saveError);
        }
        await supabase
            .from('materials')
            .update({ has_analysis: true })
            .eq('id', materialId);
        const summary = {
            totalKeyConcepts: extracted.keyConcepts.length,
            totalFlashcards: extracted.flashcards.length,
            totalPracticeQuestions: extracted.practiceQuestions.length,
            hasStructuredContent: !!extracted.structuredContent,
        };
        return NextResponse.json({
            success: true,
            materialId,
            materialTitle: material.title,
            extracted,
            summary,
            message: `Analysis complete! Generated ${summary.totalFlashcards} flashcards and ${summary.totalPracticeQuestions} practice questions.`
        });
    }
    catch (error: any) {
        console.error('Material analysis API error:', error);
        return NextResponse.json({ error: error.message || 'Failed to analyze material' }, { status: 500 });
    }
}
