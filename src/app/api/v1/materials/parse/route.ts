import { z } from 'zod';
import { handleParseMaterial } from '@/lib/api/handlers/parse-material';
import { withAuth } from '@/lib/auth/getUser';
import { checkRateLimit, rateLimitResponse } from '@/lib/ai/rate-limit';
export const dynamic = 'force-dynamic';
const ParseRequest = z.object({
    content: z.string().min(1, 'content is required').max(50000),
    courseId: z.string().uuid(),
    title: z.string().max(500).optional(),
});
export const POST = withAuth(async (request, auth) => {
    let body: unknown;
    try {
        body = await request.json();
    }
    catch {
        return Response.json({ error: 'Body must be valid JSON' }, { status: 400 });
    }
    const parsed = ParseRequest.safeParse(body);
    if (!parsed.success) {
        return Response.json({ error: 'Invalid request', details: parsed.error.flatten().fieldErrors }, { status: 400 });
    }
    const limit = await checkRateLimit(auth.supabase, auth.user.id, 'parse');
    if (!limit.allowed)
        return rateLimitResponse(limit);
    const forwarded = new Request(request.url, {
        method: 'POST',
        headers: request.headers,
        body: JSON.stringify(parsed.data),
    });
    return handleParseMaterial(forwarded, auth);
});
