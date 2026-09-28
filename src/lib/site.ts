const DEV_URL = 'http://localhost:3000';
export function siteUrl(env: NodeJS.ProcessEnv = process.env): string {
    const raw = env.NEXT_PUBLIC_APP_URL?.trim();
    if (!raw)
        return DEV_URL;
    const withScheme = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    return withScheme.replace(/\/+$/, '');
}
export function absoluteUrl(path: string, env: NodeJS.ProcessEnv = process.env): string {
    const base = siteUrl(env);
    return path === '/' ? base : `${base}/${path.replace(/^\/+/, '')}`;
}
export function isIndexable(env: NodeJS.ProcessEnv = process.env): boolean {
    return env.NEXT_PUBLIC_ENVIRONMENT === 'production';
}
export const PUBLIC_ROUTES = ['/', '/login', '/privacy', '/terms'] as const;
export const DISALLOWED = ['/api/', '/admin', '/dashboard', '/settings', '/chat'] as const;
