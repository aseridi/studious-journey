import mammoth from 'mammoth';
export async function processFileForVision(fileBuffer: Buffer, originalMimeType: string): Promise<{
    buffer: Buffer;
    mimeType: string;
}> {
    if (originalMimeType.startsWith('image/')) {
        return {
            buffer: fileBuffer,
            mimeType: originalMimeType
        };
    }
    if (originalMimeType === 'application/pdf') {
        return {
            buffer: fileBuffer,
            mimeType: 'application/pdf'
        };
    }
    if (originalMimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
        originalMimeType === 'application/msword') {
        const result = await mammoth.extractRawText({ buffer: fileBuffer });
        const textBuffer = Buffer.from(result.value, 'utf-8');
        return {
            buffer: textBuffer,
            mimeType: 'text/plain'
        };
    }
    if (originalMimeType.startsWith('text/')) {
        return {
            buffer: fileBuffer,
            mimeType: originalMimeType
        };
    }
    throw new Error(`Unsupported file type: ${originalMimeType}`);
}
export async function extractPdfText(fileBuffer: Buffer): Promise<string> {
    try {
        const { parsePDF } = await import('./parser');
        const { text } = await parsePDF(fileBuffer);
        return text;
    }
    catch (error) {
        console.error('PDF text extraction error:', error);
        throw new Error('Failed to extract text from PDF');
    }
}
export async function extractWordText(fileBuffer: Buffer): Promise<string> {
    try {
        const result = await mammoth.extractRawText({ buffer: fileBuffer });
        return result.value;
    }
    catch (error) {
        console.error('Word text extraction error:', error);
        throw new Error('Failed to extract text from Word document');
    }
}
export function isSupportedFileType(mimeType: string): boolean {
    const supportedTypes = [
        'application/pdf',
        'image/jpeg',
        'image/png',
        'image/webp',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/msword',
        'text/plain',
        'text/markdown'
    ];
    return supportedTypes.includes(mimeType);
}
