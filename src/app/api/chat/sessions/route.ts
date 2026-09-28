import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getChatSessionsWithPreview, createChatSession } from '@/lib/supabase/queries';
export async function GET(request: NextRequest) {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { searchParams } = new URL(request.url);
    const courseId = searchParams.get('courseId') || undefined;
    const limit = parseInt(searchParams.get('limit') || '20');
    const offset = parseInt(searchParams.get('offset') || '0');
    try {
        const sessions = await getChatSessionsWithPreview(supabase, user.id, {
            courseId,
            limit,
            offset
        });
        return NextResponse.json({ sessions });
    }
    catch (error) {
        console.error('Error fetching chat sessions:', error);
        return NextResponse.json({ error: 'Failed to fetch chat sessions' }, { status: 500 });
    }
}
export async function POST(request: NextRequest) {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    try {
        const body = await request.json();
        const { courseId, title } = body;
        const session = await createChatSession(supabase, {
            user_id: user.id,
            course_id: courseId || null,
            title: title || null,
            topics_discussed: []
        });
        return NextResponse.json({ session });
    }
    catch (error) {
        console.error('Error creating chat session:', error);
        return NextResponse.json({ error: 'Failed to create chat session' }, { status: 500 });
    }
}
