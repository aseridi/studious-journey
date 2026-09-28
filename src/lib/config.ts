function resolveAppUrl(): string {
    const candidate = process.env.NEXT_PUBLIC_APP_URL ||
        process.env.URL ||
        process.env.DEPLOY_PRIME_URL;
    if (candidate)
        return candidate.replace(/\/$/, '');
    if (process.env.NODE_ENV === 'production') {
        console.error('[config] No app URL is set. Links in reminder emails and password ' +
            'recovery will point at localhost. Set NEXT_PUBLIC_APP_URL in your ' +
            'Netlify environment variables.');
    }
    return 'http://localhost:3000';
}
export const APP_URL = resolveAppUrl();
