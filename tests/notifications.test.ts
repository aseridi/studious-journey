import { describe, it, expect, vi, beforeEach } from 'vitest';
import { scheduleAssignmentNotifications } from '@/lib/notifications/engine';
import type { Assignment } from '@/types/database';
function stubClient() {
    const inserted: Record<string, unknown>[][] = [];
    const client = {
        from: () => ({
            insert: async (rows: Record<string, unknown>[]) => {
                inserted.push(rows);
                return { error: null };
            },
        }),
    };
    return { client, inserted };
}
const daysFromNow = (n: number) => {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return d.toISOString();
};
const assignmentDue = (days: number) => ({
    id: 'assign-1',
    user_id: 'user-1',
    title: 'Problem Set 3',
    due_date: daysFromNow(days),
}) as unknown as Assignment;
beforeEach(() => vi.clearAllMocks());
describe('scheduleAssignmentNotifications', () => {
    it('schedules the full ladder for a distant deadline', () => {
        const { client, inserted } = stubClient();
        return scheduleAssignmentNotifications(client as never, assignmentDue(20)).then((n) => {
            expect(n).toBe(7);
            expect(inserted).toHaveLength(1);
            expect(inserted[0]).toHaveLength(7);
        });
    });
    it('skips steps that would already be in the past', async () => {
        const { client } = stubClient();
        const n = await scheduleAssignmentNotifications(client as never, assignmentDue(4));
        expect(n).toBe(4);
    });
    it('schedules nothing for a deadline already gone', async () => {
        const { client, inserted } = stubClient();
        const n = await scheduleAssignmentNotifications(client as never, assignmentDue(-3));
        expect(n).toBe(0);
        expect(inserted).toHaveLength(0);
    });
    it('escalates as the deadline approaches', async () => {
        const { client, inserted } = stubClient();
        await scheduleAssignmentNotifications(client as never, assignmentDue(20));
        const rows = inserted[0] as Array<{
            days_until_due: number;
            escalation_level: number;
        }>;
        const byDay = Object.fromEntries(rows.map(r => [r.days_until_due, r.escalation_level]));
        expect(byDay[14]).toBeLessThan(byDay[0]);
        expect(byDay[0]).toBe(4);
    });
    it('deep-links every reminder at the submission page', async () => {
        const { client, inserted } = stubClient();
        await scheduleAssignmentNotifications(client as never, assignmentDue(20));
        const rows = inserted[0] as Array<{
            link: string;
            assignment_id: string;
        }>;
        expect(rows.every(r => r.link === '/assignments/assign-1/submit')).toBe(true);
        expect(rows.every(r => r.assignment_id === 'assign-1')).toBe(true);
    });
    it('returns zero rather than throwing when there is no due date', async () => {
        const { client } = stubClient();
        const noDate = { id: 'a', user_id: 'u', title: 'x', due_date: null } as unknown as Assignment;
        expect(await scheduleAssignmentNotifications(client as never, noDate)).toBe(0);
    });
    it('reports zero when the insert fails instead of claiming success', async () => {
        const client = {
            from: () => ({ insert: async () => ({ error: { message: 'boom' } }) }),
        };
        expect(await scheduleAssignmentNotifications(client as never, assignmentDue(20))).toBe(0);
    });
    it('honours a custom schedule', async () => {
        const { client } = stubClient();
        const n = await scheduleAssignmentNotifications(client as never, assignmentDue(20), [
            { daysBefore: 7, escalationLevel: 1, channel: 'email' },
            { daysBefore: 1, escalationLevel: 3, channel: 'both' },
        ]);
        expect(n).toBe(2);
    });
});
