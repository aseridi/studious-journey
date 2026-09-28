function normalise(code: string): string {
    return code.toUpperCase().replace(/[^A-Z0-9]/g, '');
}
function variants(code: string): string[] {
    const trimmed = code.trim();
    if (!trimmed)
        return [];
    const out = new Set<string>([normalise(trimmed)]);
    const slash = trimmed.match(/^([A-Za-z]+)\s*([0-9A-Za-z]+)((?:\s*\/\s*[0-9A-Za-z]+)+)$/);
    if (slash) {
        const [, prefix, first, rest] = slash;
        out.add(normalise(prefix + first));
        for (const part of rest.split('/')) {
            const p = part.trim();
            if (p)
                out.add(normalise(prefix + p));
        }
    }
    return [...out].filter(Boolean);
}
export type CodeMatch = 'match' | 'mismatch' | 'unknown';
export function compareCourseCode(documentCode: string | null | undefined, selectedCode: string | null | undefined): CodeMatch {
    if (!documentCode?.trim() || !selectedCode?.trim())
        return 'unknown';
    const fromDoc = variants(documentCode);
    const fromCourse = variants(selectedCode);
    if (fromDoc.length === 0 || fromCourse.length === 0)
        return 'unknown';
    for (const d of fromDoc) {
        for (const c of fromCourse) {
            if (d === c)
                return 'match';
            if (d.startsWith(c) || c.startsWith(d))
                return 'match';
        }
    }
    return 'mismatch';
}
