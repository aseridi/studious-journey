import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
const EXPIRES_IN = 3600;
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
        const { data: material, error: materialError } = await supabase
            .from('materials')
            .select('file_path, original_filename, title, user_id')
            .eq('id', (await params).id)
            .eq('user_id', user.id)
            .single();
        if (materialError || !material) {
            return NextResponse.json({ error: 'Material not found' }, { status: 404 });
        }
        if (!material.file_path) {
            return NextResponse.json({ error: 'This material has no uploaded file.' }, { status: 404 });
        }
        const wantsDownload = new URL(request.url).searchParams.get('download') !== null;
        const filename = material.original_filename || material.title || 'material';
        const { data, error: urlError } = await supabase.storage
            .from('materials')
            .createSignedUrl(material.file_path, EXPIRES_IN, wantsDownload ? { download: filename } : undefined);
        if (urlError || !data) {
            console.error('Error generating signed URL:', urlError);
            return NextResponse.json({ error: 'Failed to generate file URL' }, { status: 500 });
        }
        return NextResponse.json({
            url: data.signedUrl,
            filename,
            expiresIn: EXPIRES_IN,
        });
    }
    catch (error) {
        console.error('URL generation API error:', error);
        return NextResponse.json({ error: 'Failed to generate URL' }, { status: 500 });
    }
}
