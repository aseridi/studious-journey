import type { Config, Context } from "@netlify/functions";
export default async (req: Request, context: Context) => {
    if (process.env.CONTEXT && process.env.CONTEXT !== 'production') {
        console.log(`[cron] skipping in context "${process.env.CONTEXT}"`);
        return new Response(JSON.stringify({ skipped: true, context: process.env.CONTEXT }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    const siteUrl = process.env.URL || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const cronSecret = process.env.CRON_SECRET;
    try {
        const response = await fetch(`${siteUrl}/api/notifications/process`, {
            method: 'GET',
            headers: {
                'Authorization': cronSecret ? `Bearer ${cronSecret}` : '',
                'Content-Type': 'application/json'
            }
        });
        const data = await response.json();
        console.log('Notification processing result:', data);
        return new Response(JSON.stringify(data), {
            status: response.status,
            headers: { 'Content-Type': 'application/json' }
        });
    }
    catch (error) {
        console.error('Scheduled notification error:', error);
        return new Response(JSON.stringify({ error: 'Failed to process notifications' }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' }
        });
    }
};
export const config: Config = {
    schedule: "*/15 * * * *"
};
