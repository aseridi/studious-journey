import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
const MAX_FILE_SIZE = 1024 * 1024;
const ALLOWED_EXTENSIONS = [
    '.txt', '.md', '.java', '.py', '.cpp', '.c', '.h', '.hpp',
    '.js', '.ts', '.jsx', '.tsx', '.html', '.css', '.json',
    '.xml', '.yaml', '.yml', '.sql', '.sh', '.bash', '.r', '.m'
];
export async function POST(request: NextRequest) {
    try {
        const supabase = await createClient();
        const { data: { user }, error: authError, } = await supabase.auth.getUser();
        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        const formData = await request.formData();
        const file = formData.get('file') as File;
        const assignmentId = formData.get('assignmentId') as string;
        if (!file || !assignmentId) {
            return NextResponse.json({ error: 'File and assignment ID are required' }, { status: 400 });
        }
        const fileExtension = '.' + file.name.split('.').pop()?.toLowerCase();
        if (!ALLOWED_EXTENSIONS.includes(fileExtension)) {
            return NextResponse.json({ error: `File type ${fileExtension} not allowed. Only text and code files are supported.` }, { status: 400 });
        }
        if (file.size > MAX_FILE_SIZE) {
            return NextResponse.json({ error: `File too large. Maximum size is ${MAX_FILE_SIZE / 1024}KB` }, { status: 400 });
        }
        const { data: assignment } = await supabase
            .from('assignments')
            .select('id, user_id')
            .eq('id', assignmentId)
            .eq('user_id', user.id)
            .single();
        if (!assignment) {
            return NextResponse.json({ error: 'Assignment not found' }, { status: 404 });
        }
        const arrayBuffer = await file.arrayBuffer();
        const textContent = new TextDecoder('utf-8').decode(arrayBuffer);
        if (textContent.includes('\ufffd')) {
            return NextResponse.json({ error: 'File appears to be binary. Only text files are allowed.' }, { status: 400 });
        }
        const filePath = `${user.id}/${assignmentId}/${Date.now()}_${file.name}`;
        const { error: uploadError } = await supabase.storage
            .from('submissions')
            .upload(filePath, file, {
            contentType: file.type || 'text/plain',
            upsert: false,
        });
        if (uploadError) {
            console.error('Storage upload error:', uploadError);
            return NextResponse.json({ error: 'Failed to upload file' }, { status: 500 });
        }
        return NextResponse.json({
            success: true,
            filePath,
            fileName: file.name,
            fileSize: file.size,
            content: textContent,
        });
    }
    catch (error) {
        console.error('Upload error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
