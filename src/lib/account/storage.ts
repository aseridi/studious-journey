import type { SupabaseClient } from '@supabase/supabase-js';
const PAGE = 1000;
const REMOVE_BATCH = 500;
export async function listAllObjects(client: SupabaseClient, bucket: string, prefix: string): Promise<{
    paths: string[];
    error: string | null;
}> {
    const paths: string[] = [];
    const queue = [prefix];
    while (queue.length > 0) {
        const dir = queue.shift() as string;
        let offset = 0;
        for (;;) {
            const { data, error } = await client.storage
                .from(bucket)
                .list(dir, { limit: PAGE, offset });
            if (error) {
                return { paths, error: `listing ${bucket}/${dir}: ${error.message}` };
            }
            if (!data || data.length === 0)
                break;
            for (const entry of data) {
                const full = `${dir}/${entry.name}`;
                if (entry.id === null) {
                    queue.push(full);
                }
                else {
                    paths.push(full);
                }
            }
            if (data.length < PAGE)
                break;
            offset += data.length;
        }
    }
    return { paths, error: null };
}
export interface BucketPurge {
    bucket: string;
    found: number;
    removed: number;
    errors: string[];
}
export async function purgeUserPrefix(client: SupabaseClient, bucket: string, userId: string): Promise<BucketPurge> {
    const result: BucketPurge = { bucket, found: 0, removed: 0, errors: [] };
    const { paths, error: listError } = await listAllObjects(client, bucket, userId);
    if (listError)
        result.errors.push(listError);
    result.found = paths.length;
    if (paths.length === 0)
        return result;
    for (let i = 0; i < paths.length; i += REMOVE_BATCH) {
        const batch = paths.slice(i, i + REMOVE_BATCH);
        const { data, error } = await client.storage.from(bucket).remove(batch);
        if (error) {
            result.errors.push(`removing ${batch.length} from ${bucket}: ${error.message}`);
            continue;
        }
        result.removed += data?.length ?? batch.length;
    }
    return result;
}
