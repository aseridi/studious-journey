import { NextResponse, type NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';
const protectedRoutes = [
    '/dashboard',
    '/chat',
    '/assignments',
    '/calendar',
    '/courses',
    '/notifications',
    '/settings',
    '/materials',
    '/progress',
    '/admin',
];
const authRoutes = ['/login', '/signup', '/reset-password'];
export async function proxy(request: NextRequest) {
    const { response, user } = await updateSession(request);
    const { pathname } = request.nextUrl;
    const isProtectedRoute = protectedRoutes.some(route => pathname.startsWith(route));
    const isAuthRoute = authRoutes.some(route => pathname.startsWith(route));
    if (isProtectedRoute && !user) {
        const redirectUrl = new URL('/login', request.url);
        redirectUrl.searchParams.set('redirect', pathname);
        return NextResponse.redirect(redirectUrl);
    }
    if (isAuthRoute && user) {
        return NextResponse.redirect(new URL('/dashboard', request.url));
    }
    return response;
}
export const config = {
    matcher: [
        '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
    ],
};
