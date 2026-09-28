import { NextRequest, NextResponse } from 'next/server';
import { endOfDayInZone, isPlausibleAcademicDate, buildDateContext, semesterWindowFrom } from '@/lib/dates';
import type { AuthedRequest } from '@/lib/auth/getUser';
import { parseAcademicContent, ParsedContent } from '@/lib/ai/services';
import { createMaterial, updateMaterial, createAssignment, createCalendarEvent, getCourse, updateStudentContext, getStudentContext } from '@/lib/supabase/queries';
import { addDays, parseISO, format } from 'date-fns';
import { daysUntilPhrase } from '@/lib/plural';
export async function handleParseMaterial(request: Request, auth: AuthedRequest): Promise<Response> {
    const { user, supabase } = auth;
    try {
        const body = await request.json();
        const { content, courseId, title, materialType = 'announcement' } = body;
        if (!content || !courseId) {
            return NextResponse.json({ error: 'Content and courseId are required' }, { status: 400 });
        }
        const course = await getCourse(supabase, courseId);
        const { data: profile } = await supabase
            .from('profiles')
            .select('timezone, semester_start_date')
            .eq('id', user.id)
            .single();
        const semester = semesterWindowFrom(course, profile);
        const skippedDates: Array<{
            date: string;
            description: string;
            reason: string;
        }> = [];
        const contextHint = [
            `This is from ${course.name} (${course.code || ''}) class.`,
            `Professor: ${course.professor || 'Unknown'}.`,
            buildDateContext(semester),
        ].join('\n');
        const parsed: ParsedContent = await parseAcademicContent(content, contextHint);
        const material = await createMaterial(supabase, {
            course_id: courseId,
            user_id: user.id,
            title: title || `Announcement - ${format(new Date(), 'MMM d, yyyy')}`,
            material_type: materialType,
            source_text: content,
            extracted_topics: parsed.topics,
            extracted_dates: parsed.dates,
            extracted_action_items: parsed.action_items,
            extracted_requirements: parsed.requirements,
            is_processed: true
        });
        const createdAssignments = [];
        for (const dateItem of parsed.dates) {
            if (dateItem.type === 'deadline' || dateItem.type === 'exam') {
                try {
                    const plausible = isPlausibleAcademicDate(dateItem.date, semester);
                    if (!plausible.plausible) {
                        console.warn(`[parse] rejecting implausible date ${dateItem.date} for ` +
                            `"${dateItem.description}": ${plausible.reason}`);
                        skippedDates.push({ date: dateItem.date, description: dateItem.description, reason: plausible.reason! });
                        continue;
                    }
                    const dueDateIso = endOfDayInZone(dateItem.date, semester.timezone);
                    const dueDate = parseISO(dueDateIso);
                    const assignment = await createAssignment(supabase, {
                        course_id: courseId,
                        user_id: user.id,
                        material_id: material.id,
                        title: dateItem.description,
                        due_date: dueDateIso,
                        topics: parsed.topics,
                        requirements: parsed.requirements,
                        priority: dateItem.type === 'exam' ? 'critical' : 'high'
                    });
                    createdAssignments.push(assignment);
                    await createCalendarEvent(supabase, {
                        user_id: user.id,
                        course_id: courseId,
                        assignment_id: assignment.id,
                        title: dateItem.description,
                        event_type: dateItem.type,
                        start_time: dueDateIso,
                        is_all_day: true,
                        color: course.color
                    });
                    const notificationDays = [5, 3, 1];
                    for (const daysBefore of notificationDays) {
                        const notifyDate = addDays(dueDate, -daysBefore);
                        if (notifyDate > new Date()) {
                            await supabase.from('notifications').insert({
                                user_id: user.id,
                                assignment_id: assignment.id,
                                title: `Reminder: ${dateItem.description}`,
                                message: `Due ${daysUntilPhrase(daysBefore)}`,
                                notification_type: 'reminder',
                                channel: 'both',
                                scheduled_for: notifyDate.toISOString(),
                                days_until_due: daysBefore
                            });
                        }
                    }
                }
                catch (e) {
                    console.error('Failed to create assignment from date:', dateItem, e);
                }
            }
        }
        if (parsed.requirements.length > 0) {
            const existingContext = await getStudentContext(supabase, user.id, courseId);
            if (existingContext) {
                const recentTopics = [
                    ...new Set([
                        ...parsed.topics,
                        ...(existingContext.recent_topics_studied || [])
                    ])
                ].slice(0, 10);
                await updateStudentContext(supabase, existingContext.id, {
                    recent_topics_studied: recentTopics
                });
            }
        }
        return NextResponse.json({
            success: true,
            material,
            parsed,
            createdAssignments,
            message: `Parsed content and created ${createdAssignments.length} assignment(s)`,
            skippedDates
        });
    }
    catch (error) {
        console.error('Parse API error:', error);
        return NextResponse.json({ error: 'Failed to parse content' }, { status: 500 });
    }
}
