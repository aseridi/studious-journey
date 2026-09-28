import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { logAIInteraction, startTimer } from './logger';
type Client = SupabaseClient<Database>;
const EMBEDDING_MODEL = 'gemini-embedding-2';
export const EMBEDDING_DIMENSION = 768;
interface EmbeddingResult {
    id: string;
    material_id: string;
    course_id: string;
    chunk_index: number;
    chunk_text: string;
    topics: string[];
    similarity: number;
}
export async function generateEmbedding(text: string, taskType: 'document' | 'query' = 'document'): Promise<number[]> {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        console.warn('[embeddings] GEMINI_API_KEY not set, RAG disabled');
        return [];
    }
    const elapsed = startTimer();
    const prefix = taskType === 'query' ? 'task: search result | query: ' : 'task: search result | document: ';
    const inputText = prefix + text.slice(0, 8000);
    try {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${EMBEDDING_MODEL}:embedContent`, {
            method: 'POST',
            headers: {
                'x-goog-api-key': apiKey,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                content: { parts: [{ text: inputText }] },
                output_dimensionality: EMBEDDING_DIMENSION,
            }),
        });
        const duration = elapsed();
        if (!response.ok) {
            const error = await response.text();
            logAIInteraction({
                interaction_type: 'embedding',
                model: EMBEDDING_MODEL,
                prompt_text: inputText,
                duration_ms: duration,
                error,
                response_metadata: { status: response.status },
            }).catch(() => { });
            console.error('[embeddings] Gemini error:', response.status, error);
            return [];
        }
        const data = await response.json();
        const values: number[] = data?.embeddings?.[0]?.values ?? data?.embedding?.values ?? [];
        if (values.length !== EMBEDDING_DIMENSION) {
            console.error(`[embeddings] expected ${EMBEDDING_DIMENSION} dimensions, got ${values.length}`);
            return [];
        }
        logAIInteraction({
            interaction_type: 'embedding',
            model: EMBEDDING_MODEL,
            prompt_text: inputText,
            duration_ms: duration,
            response_metadata: { dimensions: values.length, task: taskType },
        }).catch(() => { });
        return values;
    }
    catch (error) {
        console.error('[embeddings] request failed:', error);
        return [];
    }
}
export async function generateEmbeddings(texts: string[], taskType: 'document' | 'query' = 'document'): Promise<number[][]> {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        console.warn('[embeddings] GEMINI_API_KEY not set, RAG disabled');
        return texts.map(() => []);
    }
    if (texts.length === 0)
        return [];
    const prefix = taskType === 'query' ? 'task: search result | query: ' : 'task: search result | document: ';
    const elapsed = startTimer();
    try {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${EMBEDDING_MODEL}:batchEmbedContents`, {
            method: 'POST',
            headers: { 'x-goog-api-key': apiKey, 'Content-Type': 'application/json' },
            body: JSON.stringify({
                requests: texts.map(text => ({
                    model: `models/${EMBEDDING_MODEL}`,
                    content: { parts: [{ text: prefix + text.slice(0, 8000) }] },
                    embedContentConfig: { output_dimensionality: EMBEDDING_DIMENSION },
                })),
            }),
        });
        const duration = elapsed();
        if (!response.ok) {
            const error = await response.text();
            logAIInteraction({
                interaction_type: 'embedding',
                model: EMBEDDING_MODEL,
                prompt_text: `[batch of ${texts.length}]`,
                duration_ms: duration,
                error,
                response_metadata: { status: response.status, batch_size: texts.length },
            }).catch(() => { });
            console.error('[embeddings] batch failed:', response.status, error);
            return texts.map(() => []);
        }
        const data = await response.json();
        const results: number[][] = (data?.embeddings ?? []).map((e: {
            values?: number[];
        }) => {
            const v = e?.values ?? [];
            return v.length === EMBEDDING_DIMENSION ? v : [];
        });
        logAIInteraction({
            interaction_type: 'embedding',
            model: EMBEDDING_MODEL,
            prompt_text: `[batch of ${texts.length}]`,
            duration_ms: duration,
            response_metadata: {
                batch_size: texts.length,
                returned: results.length,
                usable: results.filter(v => v.length > 0).length,
                task: taskType,
            },
        }).catch(() => { });
        while (results.length < texts.length)
            results.push([]);
        return results;
    }
    catch (error) {
        console.error('[embeddings] batch request failed:', error);
        return texts.map(() => []);
    }
}
export async function searchMaterialEmbeddings(client: Client, query: string, options?: {
    courseId?: string;
    limit?: number;
    threshold?: number;
}): Promise<EmbeddingResult[]> {
    const embedding = await generateEmbedding(query, 'query');
    if (embedding.length === 0) {
        return [];
    }
    const limit = options?.limit || 5;
    const threshold = options?.threshold || 0.7;
    try {
        let query_sql = `
      SELECT
        id,
        material_id,
        course_id,
        chunk_index,
        chunk_text,
        topics,
        1 - (embedding <=> $1::vector) as similarity
      FROM material_embeddings
      WHERE 1 - (embedding <=> $1::vector) > $2
    `;
        const params: any[] = [`[${embedding.join(',')}]`, threshold];
        if (options?.courseId) {
            query_sql += ` AND course_id = $3`;
            params.push(options.courseId);
        }
        query_sql += ` ORDER BY similarity DESC LIMIT $${params.length + 1}`;
        params.push(limit);
        const { data, error } = await client.rpc('match_material_embeddings', {
            query_embedding: embedding,
            match_threshold: threshold,
            match_count: limit,
            filter_course_id: options?.courseId ?? undefined
        });
        if (error) {
            console.warn('RPC not found, vector search disabled:', error.message);
            return [];
        }
        return data || [];
    }
    catch (error) {
        console.error('Error searching embeddings:', error);
        return [];
    }
}
export function formatRAGContext(results: EmbeddingResult[]): string {
    if (results.length === 0) {
        return '';
    }
    const formattedChunks = results.map((r, i) => {
        const topics = r.topics?.length ? `Topics: ${r.topics.join(', ')}` : '';
        return `[Source ${i + 1}${topics ? ` - ${topics}` : ''}]\n${r.chunk_text}`;
    });
    return `
<relevant_materials>
The following excerpts from the student's course materials may be relevant:

${formattedChunks.join('\n\n')}
</relevant_materials>
`;
}
export function chunkText(text: string, options?: {
    chunkSize?: number;
    chunkOverlap?: number;
}): string[] {
    const chunkSize = options?.chunkSize || 500;
    const chunkOverlap = options?.chunkOverlap || 100;
    const chunks: string[] = [];
    let start = 0;
    while (start < text.length) {
        let end = start + chunkSize;
        if (end < text.length) {
            const nextPeriod = text.indexOf('.', end - 50);
            if (nextPeriod !== -1 && nextPeriod < end + 50) {
                end = nextPeriod + 1;
            }
        }
        chunks.push(text.slice(start, end).trim());
        start = end - chunkOverlap;
    }
    return chunks.filter(c => c.length > 50);
}
export async function createMaterialEmbeddings(client: Client, materialId: string, courseId: string, content: string, topics?: string[]): Promise<{
    indexed: number;
    skipped: number;
}> {
    const chunks = chunkText(content);
    if (chunks.length === 0)
        return { indexed: 0, skipped: 0 };
    const MAX_CHUNKS = 200;
    const capped = chunks.slice(0, MAX_CHUNKS);
    if (chunks.length > MAX_CHUNKS) {
        console.warn(`[embeddings] ${materialId}: indexing first ${MAX_CHUNKS} of ${chunks.length} chunks`);
    }
    const BATCH_SIZE = 50;
    const rows: Array<{
        material_id: string;
        course_id: string;
        chunk_index: number;
        chunk_text: string;
        embedding: unknown;
        topics: string[];
    }> = [];
    for (let offset = 0; offset < capped.length; offset += BATCH_SIZE) {
        const slice = capped.slice(offset, offset + BATCH_SIZE);
        const vectors = await generateEmbeddings(slice, 'document');
        slice.forEach((chunk, i) => {
            const embedding = vectors[i];
            if (!embedding || embedding.length === 0)
                return;
            rows.push({
                material_id: materialId,
                course_id: courseId,
                chunk_index: offset + i,
                chunk_text: chunk,
                embedding: embedding as unknown,
                topics: topics || [],
            });
        });
    }
    if (rows.length === 0) {
        console.error(`[embeddings] ${materialId}: no chunks could be embedded`);
        return { indexed: 0, skipped: capped.length };
    }
    const { error } = await client
        .from('material_embeddings')
        .insert(rows as never);
    if (error) {
        console.error(`[embeddings] ${materialId}: bulk insert failed:`, error.message);
        return { indexed: 0, skipped: capped.length };
    }
    return { indexed: rows.length, skipped: capped.length - rows.length };
}
export async function deleteMaterialEmbeddings(client: Client, materialId: string): Promise<boolean> {
    try {
        const { error } = await client
            .from('material_embeddings')
            .delete()
            .eq('material_id', materialId);
        if (error) {
            console.error('Error deleting embeddings:', error);
            return false;
        }
        return true;
    }
    catch (error) {
        console.error('Error deleting material embeddings:', error);
        return false;
    }
}
