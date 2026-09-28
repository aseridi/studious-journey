import { NextRequest, NextResponse } from 'next/server';
import { createMaterialEmbeddings } from '@/lib/ai/embeddings';
import { parseFile } from '@/lib/files/parser';
import { createClient } from '@/lib/supabase/server';
import { maxFileSize, supportedFileTypes } from '@/lib/validations/material';
export async function POST(request: NextRequest) {
    try {
        const supabase = await createClient();
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        const formData = await request.formData();
        const file = formData.get('file') as File | null;
        const courseId = formData.get('courseId') as string;
        const title = formData.get('title') as string | null;
        const type = formData.get('type') as string || 'other';
        if (!file || !courseId) {
            return NextResponse.json({ error: 'File and courseId are required' }, { status: 400 });
        }
        if (file.size > maxFileSize) {
            return NextResponse.json({ error: 'File size exceeds 10MB limit' }, { status: 400 });
        }
        const allowedMimeTypes = Object.keys(supportedFileTypes);
        if (!allowedMimeTypes.includes(file.type)) {
            return NextResponse.json({ error: 'File type not supported. Please upload PDF, DOC, DOCX, PPT, PPTX, TXT, MD, PNG, or JPG files.' }, { status: 400 });
        }
        const { data: course, error: courseError } = await supabase
            .from('courses')
            .select('id, name, code')
            .eq('id', courseId)
            .eq('user_id', user.id)
            .single();
        if (courseError || !course) {
            return NextResponse.json({ error: 'Course not found' }, { status: 404 });
        }
        const buffer = Buffer.from(await file.arrayBuffer());
        const fileExt = file.name.split('.').pop()?.toLowerCase() || 'bin';
        const timestamp = Date.now();
        const sanitizedName = file.name
            .replace(/\.[^/.]+$/, '')
            .replace(/[^a-zA-Z0-9-_]/g, '_')
            .substring(0, 50);
        const filePath = `${user.id}/${courseId}/${timestamp}_${sanitizedName}.${fileExt}`;
        const { error: uploadError, data: uploadData } = await supabase.storage
            .from('materials')
            .upload(filePath, buffer, {
            contentType: file.type,
            upsert: false
        });
        if (uploadError) {
            console.error('Upload error:', uploadError);
            return NextResponse.json({ error: 'Failed to upload file to storage' }, { status: 500 });
        }
        let textContent: string | null = null;
        let parseError: string | null = null;
        try {
            const parsed = await parseFile(buffer, file.name);
            textContent = parsed.text?.trim() || null;
            if (!textContent) {
                parseError = 'No text found in file (it may be a scanned image needing OCR)';
            }
        }
        catch (err) {
            parseError = err instanceof Error ? err.message : String(err);
            console.error(`[upload] text extraction failed for ${file.name}:`, parseError);
        }
        const materialData = {
            user_id: user.id,
            course_id: courseId,
            title: title || file.name.replace(/\.[^/.]+$/, ''),
            material_type: type,
            raw_text: textContent,
            file_path: filePath,
            file_size: file.size,
            mime_type: file.type,
            original_filename: file.name,
            is_processed: textContent !== null,
            processing_error: parseError,
        };
        const { data: material, error: insertError } = await supabase
            .from('materials')
            .insert(materialData)
            .select(`
        *,
        course:courses(id, name, color, code)
      `)
            .single();
        if (insertError) {
            console.error('Insert error:', insertError);
            await supabase.storage.from('materials').remove([filePath]);
            return NextResponse.json({ error: 'Failed to create material record' }, { status: 500 });
        }
        let indexed = 0;
        if (textContent && textContent.length > 100) {
            try {
                const result = await createMaterialEmbeddings(supabase, material.id, material.course_id, textContent, material.extracted_topics ?? []);
                indexed = result.indexed;
                if (result.skipped > 0) {
                    console.warn(`[upload] ${material.id}: indexed ${result.indexed}, skipped ${result.skipped}`);
                }
            }
            catch (err) {
                console.error('[upload] embedding generation failed:', err);
            }
        }
        const { data: urlData } = await supabase.storage
            .from('materials')
            .createSignedUrl(filePath, 3600);
        return NextResponse.json({
            material: {
                ...material,
                signed_url: urlData?.signedUrl ?? null,
            },
            indexed_chunks: indexed,
            message: 'File uploaded successfully',
        }, { status: 201 });
    }
    catch (error) {
        console.error('Upload API error:', error);
        return NextResponse.json({ error: 'Failed to upload file' }, { status: 500 });
    }
}
