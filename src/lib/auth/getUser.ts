import { createClient as createSupabaseClient, SupabaseClient, User } from '@supabase/supabase-js';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import type { Database } from '@/types/database';
export interface AuthedRequest {
    user: User;
    supabase: SupabaseClient<Database>;
    via: 'bearer' | 'cookie';
}
export class UnauthorizedError extends Error {
    constructor(message = 'Unauthorized') {
        super(message);
        this.name = 'UnauthorizedError';
    }
}
function bearerToken(request: Request): string | null {
    const header = request.headers.get('authorization') ?? request.headers.get('Authorization');
    if (!header)
        return null;
    const [scheme, token] = header.split(' ');
    if (!scheme || scheme.toLowerCase() !== 'bearer' || !token)
        return null;
    return token.trim() || null;
}
function clientForToken(token: string): SupabaseClient<Database> {
    return createSupabaseClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
        global: { headers: { Authorization: `Bearer ${token}` } },
        auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
    });
}
export async function getUser(request: Request): Promise<AuthedRequest | null> {
    const token = bearerToken(request);
    if (token) {
        const supabase = clientForToken(token);
        const { data, error } = await supabase.auth.getUser(token);
        if (error || !data.user)
            return null;
        return { user: data.user, supabase, via: 'bearer' };
    }
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user)
        return null;
    return { user: data.user, supabase, via: 'cookie' };
}
export async function requireUser(request: Request): Promise<AuthedRequest> {
    const authed = await getUser(request);
    if (!authed)
        throw new UnauthorizedError();
    return authed;
}
export function withAuth<C = unknown>(handler: (request: Request, auth: AuthedRequest, context: C) => Promise<Response>): (request: Request, context: C) => Promise<Response> {
    return async (request: Request, context: C): Promise<Response> => {
        const authed = await getUser(request);
        if (!authed) {
            return Response.json({ error: 'Unauthorized' }, { status: 401 });
        }
        return handler(request, authed, context);
    };
}
