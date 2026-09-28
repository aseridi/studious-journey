export const MAX_SEND_ATTEMPTS = 5;
export type DeliveryState = 'in-app' | 'delivered' | 'pending' | 'retrying' | 'failed';
export interface DeliveryRow {
    channel?: string | null;
    is_sent?: boolean | null;
    send_attempts?: number | null;
    last_error?: string | null;
    last_attempt_at?: string | null;
}
export interface DeliveryStatus {
    state: DeliveryState;
    attempts: number;
    error: string | null;
    lastAttemptAt: string | null;
    needsAttention: boolean;
}
export function deliveryStatus(row: DeliveryRow): DeliveryStatus {
    const attempts = row.send_attempts ?? 0;
    const error = row.last_error?.trim() || null;
    const lastAttemptAt = row.last_attempt_at ?? null;
    const base = { attempts, error, lastAttemptAt };
    if (row.channel === 'browser') {
        return { ...base, state: 'in-app', needsAttention: false };
    }
    if (row.is_sent) {
        if (error)
            return { ...base, state: 'failed', needsAttention: true };
        return { ...base, state: 'delivered', needsAttention: false };
    }
    if (attempts === 0)
        return { ...base, state: 'pending', needsAttention: false };
    if (attempts >= MAX_SEND_ATTEMPTS) {
        return { ...base, state: 'failed', needsAttention: true };
    }
    return { ...base, state: 'retrying', needsAttention: true };
}
export function deliveryLabel(status: DeliveryStatus): string {
    switch (status.state) {
        case 'in-app':
            return 'In-app only';
        case 'delivered':
            return 'Emailed';
        case 'pending':
            return 'Not sent yet';
        case 'retrying':
            return `Retrying (${status.attempts} of ${MAX_SEND_ATTEMPTS})`;
        case 'failed':
            return 'Email failed';
    }
}
export function explainDeliveryError(error: string | null): string | null {
    if (!error)
        return null;
    const e = error.toLowerCase();
    if (e.includes('domain') && (e.includes('verif') || e.includes('403'))) {
        return 'The sending domain is not verified, so the email provider refused it.';
    }
    if (e.includes('api key') || e.includes('unauthorized') || e.includes('401')) {
        return 'The email provider rejected our credentials.';
    }
    if (e.includes('rate limit') || e.includes('429')) {
        return 'The email provider is rate limiting us. It will be retried.';
    }
    if (e.includes('invalid') && e.includes('email')) {
        return 'That email address was rejected as invalid.';
    }
    return error;
}
export function countNeedingAttention(rows: DeliveryRow[]): number {
    return rows.reduce((n, row) => (deliveryStatus(row).needsAttention ? n + 1 : n), 0);
}
