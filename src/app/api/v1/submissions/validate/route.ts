import { z } from 'zod';
import { handleValidateSubmission } from '@/lib/api/handlers/validate-submission';
import { withAuth } from '@/lib/auth/getUser';
import { checkRateLimit, rateLimitResponse } from '@/lib/ai/rate-limit';
export const dynamic = 'force-dynamic';
const ValidateRequest = z.object({
    assignmentId: z.string().uuid(),
    content: z.string().min(1, 'content is required').max(100000),
    submissionType: z.enum(['text', 'code', 'summary']).optional(),
});
export const POST = withAuth(async (request, auth) => {
    let body: unknown;
    try {
        body = await request.json();
    }
    catch {
        return Response.json({ error: 'Body must be valid JSON' }, { status: 400 });
    }
    const parsed = ValidateRequest.safeParse(body);
    if (!parsed.success) {
        return Response.json({ error: 'Invalid request', details: parsed.error.flatten().fieldErrors }, { status: 400 });
    }
    const limit = await checkRateLimit(auth.supabase, auth.user.id, 'validation');
    if (!limit.allowed)
        return rateLimitResponse(limit);
    const forwarded = new Request(request.url, {
        method: 'POST',
        headers: request.headers,
        body: JSON.stringify(parsed.data),
    });
    return handleValidateSubmission(forwarded, auth);
});
