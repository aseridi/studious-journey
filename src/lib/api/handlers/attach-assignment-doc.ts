import { NextResponse } from 'next/server';
import type { AuthedRequest } from '@/lib/auth/getUser';
import { parseFile } from '@/lib/files/parser';
import { createMaterialEmbeddings } from '@/lib/ai/embeddings';
const MAX_BYTES = 20 * 1024 * 1024;
export async function handleAttachAssignmentDoc(request: Request, auth: AuthedRequest, assignmentId: string): Promise<Response> {
    const { user, supabase } = auth;
    try {
        const { data: assignment, error: assignmentError } = await supabase
            .from('assignments')
            .select('id, course_id, title, material_id')
            .eq('id', assignmentId)
            .eq('user_id', user.id)
            .single();
        if (assignmentError || !assignment) {
            return NextResponse.json({ error: 'Assignment not found' }, { status: 404 });
        }
        const contentType = request.headers.get('content-type') ?? '';
        if (contentType.includes('application/json')) {
            let body: {
                materialId?: string;
            };
            try {
                body = await request.json();
            }
            catch {
                return NextResponse.json({ error: 'Body must be valid JSON' }, { status: 400 });
            }
            if (!body.materialId) {
                return NextResponse.json({ error: 'materialId is required' }, { status: 400 });
            }
            const { data: material } = await supabase
                .from('materials')
                .select('id, title, raw_text')
                .eq('id', body.materialId)
                .eq('user_id', user.id)
                .single();
            if (!material) {
                return NextResponse.json({ error: 'Material not found' }, { status: 404 });
            }
            await supabase
                .from('assignments')
                .update({ material_id: material.id })
                .eq('id', assignmentId);
            return NextResponse.json({
                attached: { id: material.id, title: material.title },
                has_text: Boolean(material.raw_text),
                message: material.raw_text
                    ? 'Attached. The validator will judge your work against this document.'
                    : 'Attached, but no text could be read from it — the validator will fall back to the assignment title.',
            });
        }
        const form = await request.formData();
        const file = form.get('file');
        if (!(file instanceof File)) {
            return NextResponse.json({ error: 'A file is required' }, { status: 400 });
        }
        if (file.size > MAX_BYTES) {
            return NextResponse.json({ error: `File is too large (max ${MAX_BYTES / 1024 / 1024}MB)` }, { status: 400 });
        }
        const buffer = Buffer.from(await file.arrayBuffer());
        let text: string | null = null;
        let parseError: string | null = null;
        try {
            const parsed = await parseFile(buffer, file.name);
            text = parsed.text?.trim() || null;
            if (!text)
                parseError = 'No text found (a scanned image would need OCR)';
        }
        catch (err) {
            parseError = err instanceof Error ? err.message : String(err);
            console.error(`[attach] could not read ${file.name}:`, parseError);
        }
        const storagePath = `${user.id}/assignments/${assignmentId}/${Date.now()}-${file.name}`;
        const { error: uploadError } = await supabase.storage
            .from('materials')
            .upload(storagePath, buffer, { contentType: file.type, upsert: false });
        if (uploadError) {
            console.error('[attach] upload failed:', uploadError);
            return NextResponse.json({ error: 'Failed to store the file' }, { status: 500 });
        }
        const { data: material, error: insertError } = await supabase
            .from('materials')
            .insert({
            user_id: user.id,
            course_id: assignment.course_id,
            title: `${assignment.title} — assignment brief`,
            material_type: 'assignment_doc',
            raw_text: text,
            file_path: storagePath,
            file_size: file.size,
            mime_type: file.type,
            original_filename: file.name,
            is_processed: text !== null,
            processing_error: parseError,
        })
            .select()
            .single();
        if (insertError || !material) {
            await supabase.storage.from('materials').remove([storagePath]);
            console.error('[attach] insert failed:', insertError);
            return NextResponse.json({ error: 'Failed to record the document' }, { status: 500 });
        }
        await supabase
            .from('assignments')
            .update({ material_id: material.id })
            .eq('id', assignmentId);
        let indexed = 0;
        if (text && text.length > 100) {
            try {
                const result = await createMaterialEmbeddings(supabase, material.id, assignment.course_id, text);
                indexed = result.indexed;
            }
            catch (err) {
                console.error('[attach] indexing failed:', err);
            }
        }
        return NextResponse.json({
            attached: { id: material.id, title: material.title },
            has_text: text !== null,
            characters: text?.length ?? 0,
            indexed_chunks: indexed,
            parse_error: parseError,
            message: text
                ? 'Attached. The validator will judge your work against this document.'
                : `Attached, but no text could be read (${parseError}). The validator will fall back to the assignment title.`,
        }, { status: 201 });
    }
    catch (error) {
        console.error('[attach] unexpected error:', error);
        return NextResponse.json({ error: 'Failed to attach the document' }, { status: 500 });
    }
}
