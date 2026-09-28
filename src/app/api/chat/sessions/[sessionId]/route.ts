import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getChatSession, getChatMessages, updateChatSession, deleteChatSession } from '@/lib/supabase/queries';
interface RouteParams {
    params: Promise<{
        sessionId: string;
    }>;
}
export async function GET(request: NextRequest, { params }: RouteParams) {
    const { sessionId } = await params;
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    try {
        const [session, messages] = await Promise.all([
            getChatSession(supabase, sessionId),
            getChatMessages(supabase, sessionId)
        ]);
        if (session.user_id !== user.id) {
            return NextResponse.json({ error: 'Not found' }, { status: 404 });
        }
        return NextResponse.json({ session, messages });
    }
    catch (error) {
        console.error('Error fetching chat session:', error);
        return NextResponse.json({ error: 'Failed to fetch chat session' }, { status: 500 });
    }
}
export async function PATCH(request: NextRequest, { params }: RouteParams) {
    const { sessionId } = await params;
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    try {
        const existingSession = await getChatSession(supabase, sessionId);
        if (existingSession.user_id !== user.id) {
            return NextResponse.json({ error: 'Not found' }, { status: 404 });
        }
        const body = await request.json();
        const { title, summary, topics_discussed } = body;
        const session = await updateChatSession(supabase, sessionId, {
            ...(title !== undefined && { title }),
            ...(summary !== undefined && { summary }),
            ...(topics_discussed !== undefined && { topics_discussed })
        });
        return NextResponse.json({ session });
    }
    catch (error) {
        console.error('Error updating chat session:', error);
        return NextResponse.json({ error: 'Failed to update chat session' }, { status: 500 });
    }
}
export async function DELETE(request: NextRequest, { params }: RouteParams) {
    const { sessionId } = await params;
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    try {
        const existingSession = await getChatSession(supabase, sessionId);
        if (existingSession.user_id !== user.id) {
            return NextResponse.json({ error: 'Not found' }, { status: 404 });
        }
        await deleteChatSession(supabase, sessionId);
        return NextResponse.json({ success: true });
    }
    catch (error) {
        console.error('Error deleting chat session:', error);
        return NextResponse.json({ error: 'Failed to delete chat session' }, { status: 500 });
    }
}
