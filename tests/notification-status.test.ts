import { describe, it, expect } from 'vitest';
import { deliveryStatus, deliveryLabel, explainDeliveryError, countNeedingAttention, MAX_SEND_ATTEMPTS, } from '@/lib/notifications/status';
describe('deliveryStatus', () => {
    it('reads a clean send as delivered', () => {
        const s = deliveryStatus({ channel: 'email', is_sent: true, send_attempts: 1, last_error: null });
        expect(s.state).toBe('delivered');
        expect(s.needsAttention).toBe(false);
    });
    it('does not call an exhausted failure "delivered"', () => {
        const s = deliveryStatus({
            channel: 'email',
            is_sent: true,
            send_attempts: MAX_SEND_ATTEMPTS,
            last_error: 'The studybuddy.app domain is not verified',
        });
        expect(s.state).toBe('failed');
        expect(s.needsAttention).toBe(true);
    });
    it('separates a retry in progress from a final failure', () => {
        const retrying = deliveryStatus({
            channel: 'both', is_sent: false, send_attempts: 2, last_error: 'timeout',
        });
        expect(retrying.state).toBe('retrying');
        const done = deliveryStatus({
            channel: 'both', is_sent: false, send_attempts: MAX_SEND_ATTEMPTS, last_error: 'timeout',
        });
        expect(done.state).toBe('failed');
    });
    it('does not accuse an untried reminder of failing', () => {
        const s = deliveryStatus({ channel: 'email', is_sent: false, send_attempts: 0, last_error: null });
        expect(s.state).toBe('pending');
        expect(s.needsAttention).toBe(false);
    });
    it('leaves browser-only reminders alone', () => {
        const s = deliveryStatus({ channel: 'browser', is_sent: false, send_attempts: 0 });
        expect(s.state).toBe('in-app');
        expect(s.needsAttention).toBe(false);
    });
    it('treats a blank error string as no error', () => {
        const s = deliveryStatus({ channel: 'email', is_sent: true, send_attempts: 1, last_error: '   ' });
        expect(s.state).toBe('delivered');
    });
    it('copes with the columns missing entirely', () => {
        expect(deliveryStatus({}).state).toBe('pending');
    });
});
describe('deliveryLabel', () => {
    it('shows how many retries are left', () => {
        const s = deliveryStatus({ channel: 'email', is_sent: false, send_attempts: 2, last_error: 'x' });
        expect(deliveryLabel(s)).toBe(`Retrying (2 of ${MAX_SEND_ATTEMPTS})`);
    });
    it('is blunt about a failure', () => {
        const s = deliveryStatus({ channel: 'email', is_sent: true, send_attempts: 5, last_error: 'x' });
        expect(deliveryLabel(s)).toBe('Email failed');
    });
});
describe('explainDeliveryError', () => {
    it('translates the one that actually happened', () => {
        expect(explainDeliveryError('403: The studybuddy.app domain is not verified'))
            .toMatch(/domain is not verified/i);
    });
    it('translates a bad key and a rate limit', () => {
        expect(explainDeliveryError('401 Unauthorized')).toMatch(/credentials/i);
        expect(explainDeliveryError('429 rate limit exceeded')).toMatch(/rate limiting/i);
    });
    it('passes an unknown error through rather than inventing a friendlier lie', () => {
        expect(explainDeliveryError('socket hang up')).toBe('socket hang up');
    });
    it('returns null for no error', () => {
        expect(explainDeliveryError(null)).toBeNull();
    });
});
describe('countNeedingAttention', () => {
    it('counts only the ones that will not arrive', () => {
        const rows = [
            { channel: 'email', is_sent: true, send_attempts: 1, last_error: null },
            { channel: 'email', is_sent: true, send_attempts: 5, last_error: 'domain not verified' },
            { channel: 'email', is_sent: false, send_attempts: 2, last_error: 'timeout' },
            { channel: 'browser', is_sent: false, send_attempts: 0 },
            { channel: 'email', is_sent: false, send_attempts: 0 },
        ];
        expect(countNeedingAttention(rows)).toBe(2);
    });
});
