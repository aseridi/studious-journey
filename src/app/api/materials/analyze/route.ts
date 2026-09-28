import { NextRequest, NextResponse } from 'next/server';
import { buildDateContext, semesterWindowFrom } from '@/lib/dates';
import { createClient } from '@/lib/supabase/server';
import { analyzeSyllabusDocument, ExtractedSyllabusData } from '@/lib/ai/gemini';
import { processFileForVision, isSupportedFileType } from '@/lib/files/processor';
export async function POST(request: NextRequest) {
    try {
        const supabase = await createClient();
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        const body = await request.json();
        const { materialId, courseId } = body;
        if (!materialId || !courseId) {
            return NextResponse.json({ error: 'materialId and courseId are required' }, { status: 400 });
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
        if (material.course_id !== courseId) {
            return NextResponse.json({ error: 'Material does not belong to this course' }, { status: 400 });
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
        const { data: course } = await supabase
            .from('courses')
            .select('name, code, professor, start_date, end_date')
            .eq('id', courseId)
            .single();
        const { data: profile } = await supabase
            .from('profiles')
            .select('timezone, semester_start_date')
            .eq('id', user.id)
            .single();
        const semester = semesterWindowFrom(course, profile);
        const contextHint = [
            course
                ? `Course: ${course.name}${course.code ? ` (${course.code})` : ''}. Professor: ${course.professor || 'Unknown'}.`
                : '',
            buildDateContext(semester),
        ].filter(Boolean).join('\n');
        const { buffer: processedBuffer, mimeType: processedMimeType } = await processFileForVision(fileBuffer, material.mime_type);
        const extracted: ExtractedSyllabusData = await analyzeSyllabusDocument(processedBuffer, processedMimeType, contextHint);
        await supabase
            .from('materials')
            .update({
            extracted_topics: [
                ...new Set([
                    ...(extracted.schedule?.map(s => s.topic) || []),
                    ...(extracted.assignments?.map(a => a.title) || [])
                ])
            ].filter(Boolean),
            extracted_dates: [
                ...(extracted.assignments?.map(a => ({
                    date: a.dueDate,
                    description: a.title,
                    type: 'deadline'
                })) || []),
                ...(extracted.quizzes?.map(q => ({
                    date: q.date,
                    description: q.title,
                    type: 'quiz'
                })) || []),
                ...(extracted.exams?.map(e => ({
                    date: e.date,
                    description: e.title,
                    type: 'exam'
                })) || [])
            ],
            is_processed: true
        })
            .eq('id', materialId);
        const summary = {
            totalClassSessions: extracted.schedule?.length || 0,
            totalAssignments: extracted.assignments?.length || 0,
            totalQuizzes: extracted.quizzes?.length || 0,
            totalExams: extracted.exams?.length || 0,
            totalTutorials: extracted.tutorials?.length || 0,
            totalItems: (extracted.schedule?.length || 0) +
                (extracted.assignments?.length || 0) +
                (extracted.quizzes?.length || 0) +
                (extracted.exams?.length || 0) +
                (extracted.tutorials?.length || 0)
        };
        return NextResponse.json({
            success: true,
            extracted,
            summary,
            message: `Analyzed successfully! Found ${summary.totalItems} items.`
        });
    }
    catch (error: any) {
        console.error('Analysis API error:', error);
        return NextResponse.json({ error: error.message || 'Failed to analyze document' }, { status: 500 });
    }
}
