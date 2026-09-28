export interface ParsedFile {
    text: string;
    metadata?: {
        pages?: number;
        title?: string;
        author?: string;
    };
}
export async function parsePDF(buffer: Buffer): Promise<ParsedFile> {
    const { getDocumentProxy, extractText } = await import('unpdf');
    const pdf = await getDocumentProxy(new Uint8Array(buffer));
    const { text, totalPages } = await extractText(pdf, { mergePages: true });
    const metadata = await pdf.getMetadata().catch(() => null);
    const info = metadata?.info as {
        Title?: string;
        Author?: string;
    } | undefined;
    return {
        text,
        metadata: {
            pages: totalPages,
            title: info?.Title,
            author: info?.Author,
        },
    };
}
export async function parseDOCX(buffer: Buffer): Promise<ParsedFile> {
    const mammoth = await import('mammoth');
    const result = await mammoth.extractRawText({ buffer });
    return {
        text: result.value
    };
}
export async function parseFile(buffer: Buffer, filename: string): Promise<ParsedFile> {
    const extension = filename.toLowerCase().split('.').pop();
    switch (extension) {
        case 'pdf':
            return parsePDF(buffer);
        case 'docx':
            return parseDOCX(buffer);
        case 'txt':
        case 'md':
            return {
                text: buffer.toString('utf-8')
            };
        default:
            throw new Error(`Unsupported file type: ${extension}`);
    }
}
export function chunkText(text: string, options: {
    chunkSize?: number;
    overlap?: number;
} = {}): string[] {
    const { chunkSize = 1000, overlap = 200 } = options;
    const chunks: string[] = [];
    const paragraphs = text.split(/\n\n+/);
    let currentChunk = '';
    for (const paragraph of paragraphs) {
        if (paragraph.length > chunkSize) {
            if (currentChunk) {
                chunks.push(currentChunk.trim());
                currentChunk = currentChunk.slice(-overlap);
            }
            const sentences = paragraph.match(/[^.!?]+[.!?]+/g) || [paragraph];
            for (const sentence of sentences) {
                if (currentChunk.length + sentence.length > chunkSize) {
                    if (currentChunk) {
                        chunks.push(currentChunk.trim());
                        currentChunk = currentChunk.slice(-overlap);
                    }
                }
                currentChunk += ' ' + sentence;
            }
        }
        else if (currentChunk.length + paragraph.length > chunkSize) {
            chunks.push(currentChunk.trim());
            currentChunk = currentChunk.slice(-overlap) + '\n\n' + paragraph;
        }
        else {
            currentChunk += '\n\n' + paragraph;
        }
    }
    if (currentChunk.trim()) {
        chunks.push(currentChunk.trim());
    }
    return chunks.filter(chunk => chunk.length > 50);
}
export function extractKeywords(text: string): string[] {
    const stopWords = new Set([
        'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for',
        'of', 'with', 'by', 'from', 'is', 'are', 'was', 'were', 'be', 'been',
        'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would',
        'could', 'should', 'may', 'might', 'must', 'can', 'this', 'that',
        'these', 'those', 'it', 'its', 'i', 'we', 'you', 'they', 'he', 'she',
        'what', 'which', 'who', 'when', 'where', 'why', 'how', 'all', 'each',
        'every', 'both', 'few', 'more', 'most', 'other', 'some', 'such', 'no',
        'not', 'only', 'own', 'same', 'so', 'than', 'too', 'very', 'just',
        'also', 'now', 'here', 'there', 'then', 'once', 'if', 'as', 'any'
    ]);
    const words = text.toLowerCase()
        .replace(/[^a-z\s]/g, ' ')
        .split(/\s+/)
        .filter(word => word.length > 3 && !stopWords.has(word));
    const frequency: Record<string, number> = {};
    for (const word of words) {
        frequency[word] = (frequency[word] || 0) + 1;
    }
    return Object.entries(frequency)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 20)
        .map(([word]) => word);
}
