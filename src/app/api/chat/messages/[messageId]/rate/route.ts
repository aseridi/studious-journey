import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { updateChatMessageRating } from '@/lib/supabase/queries';
interface RouteParams {
    params: Promise<{
        messageId: string;
    }>;
}
export async function POST(request: NextRequest, { params }: RouteParams) {
    const { messageId } = await params;
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    try {
        const body = await request.json();
        const { rating } = body;
        if (typeof rating !== 'number' || rating < -1 || rating > 5) {
            return NextResponse.json({ error: 'Invalid rating. Must be between -1 and 5' }, { status: 400 });
        }
        const { data: message, error: messageError } = await supabase
            .from('chat_messages')
            .select('*, chat_sessions!inner(user_id)')
            .eq('id', messageId)
            .single();
        if (messageError || !message) {
            return NextResponse.json({ error: 'Message not found' }, { status: 404 });
        }
        if ((message.chat_sessions as any).user_id !== user.id) {
            return NextResponse.json({ error: 'Not found' }, { status: 404 });
        }
        const updatedMessage = await updateChatMessageRating(supabase, messageId, rating);
        return NextResponse.json({ message: updatedMessage });
    }
    catch (error) {
        console.error('Error rating message:', error);
        return NextResponse.json({ error: 'Failed to rate message' }, { status: 500 });
    }
}
