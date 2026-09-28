export interface WriteResult<T = unknown> {
    data: T | null;
    error: {
        message: string;
        code?: string;
        details?: string | null;
    } | null;
}
export class WriteError extends Error {
    readonly context: string;
    readonly code?: string;
    constructor(context: string, message: string, code?: string) {
        super(`${context}: ${message}`);
        this.name = 'WriteError';
        this.context = context;
        this.code = code;
    }
}
export async function orThrow<T>(write: PromiseLike<WriteResult<T>>, context: string): Promise<T | null> {
    const { data, error } = await write;
    if (error)
        throw new WriteError(context, error.message, error.code);
    return data;
}
export async function orReport<T>(write: PromiseLike<WriteResult<T>>, context: string, failures: string[]): Promise<boolean> {
    const { error } = await write;
    if (error) {
        failures.push(`${context}: ${error.message}`);
        console.error(`[db] ${context} failed:`, error.message);
        return false;
    }
    return true;
}
