export type RefSource = 'jwt' | 'url' | 'opaque' | 'missing' | 'unparseable';
export interface RefResult {
    ref: string | null;
    source: RefSource;
}
export function refFromUrl(url: string | undefined): RefResult {
    if (!url)
        return { ref: null, source: 'missing' };
    try {
        const { hostname } = new URL(url);
        const [first] = hostname.split('.');
        return first ? { ref: first, source: 'url' } : { ref: null, source: 'unparseable' };
    }
    catch {
        return { ref: null, source: 'unparseable' };
    }
}
export function refFromKey(key: string | undefined): RefResult {
    if (!key)
        return { ref: null, source: 'missing' };
    if (key.startsWith('sb_secret_') || key.startsWith('sb_publishable_')) {
        return { ref: null, source: 'opaque' };
    }
    const parts = key.split('.');
    if (parts.length !== 3)
        return { ref: null, source: 'unparseable' };
    try {
        const payload = JSON.parse(Buffer.from(parts[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
        return typeof payload?.ref === 'string'
            ? { ref: payload.ref, source: 'jwt' }
            : { ref: null, source: 'unparseable' };
    }
    catch {
        return { ref: null, source: 'unparseable' };
    }
}
export function roleFromKey(key: string | undefined): string | null {
    if (!key)
        return null;
    const parts = key.split('.');
    if (parts.length !== 3)
        return null;
    try {
        const payload = JSON.parse(Buffer.from(parts[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
        return typeof payload?.role === 'string' ? payload.role : null;
    }
    catch {
        return null;
    }
}
export type Verdict = 'match' | 'mismatch' | 'unverifiable' | 'missing';
export function compare(urlRef: RefResult, keyRef: RefResult): Verdict {
    if (urlRef.source === 'missing' || keyRef.source === 'missing')
        return 'missing';
    if (!urlRef.ref || !keyRef.ref)
        return 'unverifiable';
    return urlRef.ref === keyRef.ref ? 'match' : 'mismatch';
}
export function describeKey(key: string | undefined): {
    present: boolean;
    format: 'legacy-jwt' | 'new-secret' | 'new-publishable' | 'unrecognised';
    prefix: string | null;
    length: number;
    looksMasked: boolean;
    hasWhitespace: boolean;
} {
    if (!key) {
        return {
            present: false,
            format: 'unrecognised',
            prefix: null,
            length: 0,
            looksMasked: false,
            hasWhitespace: false,
        };
    }
    const format = key.startsWith('sb_secret_')
        ? 'new-secret'
        : key.startsWith('sb_publishable_')
            ? 'new-publishable'
            : key.split('.').length === 3
                ? 'legacy-jwt'
                : 'unrecognised';
    return {
        present: true,
        format,
        prefix: key.slice(0, 10),
        length: key.length,
        looksMasked: /[\u2022\u00b7*]/.test(key),
        hasWhitespace: key !== key.trim() || /\s/.test(key),
    };
}
