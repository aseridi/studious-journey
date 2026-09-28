import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { announcementParseSchema } from '@/lib/validations/material';
interface ParsedAssignment {
    title: string;
    description?: string;
    dueDate?: string;
    priority?: 'low' | 'medium' | 'high' | 'critical';
}
interface ParsedEvent {
    title: string;
    date: string;
    time?: string;
    location?: string;
}
interface ParsedResult {
    summary: string;
    assignments: ParsedAssignment[];
    events: ParsedEvent[];
    importantDates: {
        date: string;
        description: string;
    }[];
    keyPoints: string[];
}
const datePatterns = [
    /(\d{1,2}\/\d{1,2}\/\d{2,4})/g,
    /(\d{1,2}-\d{1,2}-\d{2,4})/g,
    /(January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2}(?:st|nd|rd|th)?,?\s*\d{0,4}/gi,
    /(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\.?\s+\d{1,2}(?:st|nd|rd|th)?,?\s*\d{0,4}/gi,
];
const assignmentKeywords = [
    'assignment', 'homework', 'hw', 'project', 'paper', 'essay',
    'quiz', 'exam', 'test', 'midterm', 'final', 'lab', 'report',
    'due', 'submit', 'deadline', 'turn in', 'upload'
];
const eventKeywords = [
    'class', 'lecture', 'meeting', 'office hours', 'session',
    'review', 'presentation', 'workshop', 'seminar', 'guest speaker'
];
function extractDates(content: string): string[] {
    const dates: string[] = [];
    for (const pattern of datePatterns) {
        const matches = content.match(pattern);
        if (matches) {
            dates.push(...matches);
        }
    }
    return [...new Set(dates)];
}
function parseAnnouncement(content: string): ParsedResult {
    const lines = content.split('\n').filter(line => line.trim());
    const lowerContent = content.toLowerCase();
    const assignments: ParsedAssignment[] = [];
    const events: ParsedEvent[] = [];
    const importantDates: {
        date: string;
        description: string;
    }[] = [];
    const keyPoints: string[] = [];
    const dates = extractDates(content);
    lines.forEach((line) => {
        const lowerLine = line.toLowerCase();
        const hasAssignmentKeyword = assignmentKeywords.some(kw => lowerLine.includes(kw));
        const hasEventKeyword = eventKeywords.some(kw => lowerLine.includes(kw));
        if (hasAssignmentKeyword) {
            const dateMention = dates.find(d => line.includes(d));
            assignments.push({
                title: line.trim().substring(0, 100),
                dueDate: dateMention,
                priority: lowerLine.includes('final') || lowerLine.includes('midterm') ? 'high' :
                    lowerLine.includes('quiz') ? 'medium' : 'low'
            });
        }
        else if (hasEventKeyword) {
            const dateMention = dates.find(d => line.includes(d));
            events.push({
                title: line.trim().substring(0, 100),
                date: dateMention || 'TBD',
            });
        }
        if (lowerLine.includes('important') ||
            lowerLine.includes('reminder') ||
            lowerLine.includes('note:') ||
            lowerLine.includes('please') ||
            line.startsWith('•') ||
            line.startsWith('-') ||
            line.match(/^\d+\./)) {
            keyPoints.push(line.trim());
        }
    });
    dates.forEach(date => {
        const context = lines.find(line => line.includes(date));
        if (context) {
            importantDates.push({
                date,
                description: context.trim().substring(0, 200)
            });
        }
    });
    const summary = lines.slice(0, 3).join(' ').substring(0, 300) + '...';
    return {
        summary,
        assignments: assignments.slice(0, 10),
        events: events.slice(0, 10),
        importantDates: importantDates.slice(0, 10),
        keyPoints: keyPoints.slice(0, 15),
    };
}
export async function POST(request: NextRequest) {
    try {
        const supabase = await createClient();
        const { data: { user }, error: authError, } = await supabase.auth.getUser();
        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        const body = await request.json();
        const validationResult = announcementParseSchema.safeParse(body);
        if (!validationResult.success) {
            return NextResponse.json({ error: 'Validation failed', details: validationResult.error.flatten() }, { status: 400 });
        }
        const { content, courseId } = validationResult.data;
        const { data: course, error: courseError } = await supabase
            .from('courses')
            .select('id, name')
            .eq('id', courseId)
            .eq('user_id', user.id)
            .single();
        if (courseError || !course) {
            return NextResponse.json({ error: 'Course not found' }, { status: 404 });
        }
        const parsed = parseAnnouncement(content);
        const { data: material, error: materialError } = await supabase
            .from('materials')
            .insert({
            user_id: user.id,
            course_id: courseId,
            title: `Announcement - ${new Date().toLocaleDateString()}`,
            material_type: 'announcement',
            raw_text: content,
        })
            .select()
            .single();
        return NextResponse.json({
            parsed,
            material: material || null,
            course,
        });
    }
    catch (error) {
        console.error('Parse announcement error:', error);
        return NextResponse.json({ error: 'Failed to parse announcement' }, { status: 500 });
    }
}
