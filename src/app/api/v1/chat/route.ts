import { z } from 'zod';
import { handleChat } from '@/lib/api/handlers/chat';
import { withAuth } from '@/lib/auth/getUser';
import { checkRateLimit, rateLimitResponse } from '@/lib/ai/rate-limit';
export const dynamic = 'force-dynamic';
const ChatRequest = z.object({
    message: z.string().min(1, 'message is required').max(8000),
    sessionId: z.string().uuid().optional(),
    courseId: z.string().uuid().optional(),
});
export const POST = withAuth(async (request, auth) => {
    let body: unknown;
    try {
        body = await request.json();
    }
    catch {
        return Response.json({ error: 'Body must be valid JSON' }, { status: 400 });
    }
    const parsed = ChatRequest.safeParse(body);
    if (!parsed.success) {
        return Response.json({ error: 'Invalid request', details: parsed.error.flatten().fieldErrors }, { status: 400 });
    }
    const limit = await checkRateLimit(auth.supabase, auth.user.id, 'chat');
    if (!limit.allowed)
        return rateLimitResponse(limit);
    const forwarded = new Request(request.url, {
        method: 'POST',
        headers: request.headers,
        body: JSON.stringify(parsed.data),
    });
    return handleChat(forwarded, auth);
});
