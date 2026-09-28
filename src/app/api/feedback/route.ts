import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
export async function POST(request: NextRequest) {
    try {
        const supabase = await createClient();
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        const { message, pageUrl, category, screenshot } = await request.json();
        if (!message || !pageUrl) {
            return NextResponse.json({ error: 'Message and page URL are required' }, { status: 400 });
        }
        if (!['bug', 'feedback', 'suggestion'].includes(category)) {
            return NextResponse.json({ error: 'Invalid category' }, { status: 400 });
        }
        let screenshotUrl = null;
        if (screenshot) {
            try {
                const base64Data = screenshot.replace(/^data:image\/\w+;base64,/, '');
                const buffer = Buffer.from(base64Data, 'base64');
                const fileName = `${user.id}/${Date.now()}.png`;
                const { data: uploadData, error: uploadError } = await supabase.storage
                    .from('feedback-screenshots')
                    .upload(fileName, buffer, {
                    contentType: 'image/png',
                    upsert: false,
                });
                if (uploadError) {
                    console.error('Screenshot upload error:', uploadError);
                }
                else {
                    const { data: urlData } = supabase.storage
                        .from('feedback-screenshots')
                        .getPublicUrl(fileName);
                    screenshotUrl = urlData.publicUrl;
                }
            }
            catch (err) {
                console.error('Screenshot processing error:', err);
            }
        }
        const { data: feedback, error: insertError } = await supabase
            .from('feedback')
            .insert({
            user_id: user.id,
            message,
            page_url: pageUrl,
            category,
            screenshot_url: screenshotUrl,
        })
            .select()
            .single();
        if (insertError) {
            console.error('Feedback insert error:', insertError);
            return NextResponse.json({ error: 'Failed to save feedback' }, { status: 500 });
        }
        return NextResponse.json({ success: true, feedback });
    }
    catch (error) {
        console.error('Feedback submission error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}
