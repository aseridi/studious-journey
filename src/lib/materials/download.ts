export type DownloadResult = {
    ok: true;
    url: string;
    filename: string;
} | {
    ok: false;
    error: string;
};
export async function fetchDownloadUrl(materialId: string, fetcher: typeof fetch = fetch): Promise<DownloadResult> {
    let response: Response;
    try {
        response = await fetcher(`/api/materials/${materialId}/url?download=1`);
    }
    catch {
        return { ok: false, error: 'Could not reach the server. Check your connection and try again.' };
    }
    if (response.status === 401) {
        return { ok: false, error: 'Your session has expired. Sign in again to download this file.' };
    }
    let body: {
        url?: string;
        filename?: string;
        error?: string;
    } = {};
    try {
        body = await response.json();
    }
    catch {
        return { ok: false, error: `The server returned an unexpected response (${response.status}).` };
    }
    if (!response.ok) {
        return { ok: false, error: body.error || `Could not get the file (${response.status}).` };
    }
    if (!body.url) {
        return { ok: false, error: 'The server did not return a link for this file.' };
    }
    return { ok: true, url: body.url, filename: body.filename || 'material' };
}
export function openDownload(url: string, filename: string, doc: Document = document): void {
    const a = doc.createElement('a');
    a.href = url;
    a.download = filename;
    a.rel = 'noopener';
    doc.body.appendChild(a);
    a.click();
    doc.body.removeChild(a);
}
export async function downloadMaterial(materialId: string, fetcher: typeof fetch = fetch): Promise<string | null> {
    const result = await fetchDownloadUrl(materialId, fetcher);
    if (!result.ok)
        return result.error;
    openDownload(result.url, result.filename);
    return null;
}
