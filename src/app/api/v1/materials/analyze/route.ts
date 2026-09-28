import { z } from 'zod';
import { handleAnalyzeMaterial } from '@/lib/api/handlers/analyze-material';
import { withAuth } from '@/lib/auth/getUser';
import { checkRateLimit, rateLimitResponse } from '@/lib/ai/rate-limit';
export const dynamic = 'force-dynamic';
const AnalyzeRequest = z.object({
    materialId: z.string().uuid(),
});
export const POST = withAuth(async (request, auth) => {
    let body: unknown;
    try {
        body = await request.json();
    }
    catch {
        return Response.json({ error: 'Body must be valid JSON' }, { status: 400 });
    }
    const parsed = AnalyzeRequest.safeParse(body);
    if (!parsed.success) {
        return Response.json({ error: 'Invalid request', details: parsed.error.flatten().fieldErrors }, { status: 400 });
    }
    const limit = await checkRateLimit(auth.supabase, auth.user.id, 'analysis');
    if (!limit.allowed)
        return rateLimitResponse(limit);
    const forwarded = new Request(request.url, {
        method: 'POST',
        headers: request.headers,
        body: JSON.stringify(parsed.data),
    });
    return handleAnalyzeMaterial(forwarded, auth);
});
