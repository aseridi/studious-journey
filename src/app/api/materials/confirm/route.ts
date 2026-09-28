import { NextRequest, NextResponse } from 'next/server';
import { endOfDayInZone, atTimeInZone, isPlausibleAcademicDate, semesterWindowFrom } from '@/lib/dates';
import { meetingPatternFrom, meetingDatesInWeek, toClockString, distributeAcrossMeetingDays, parseTimeRange, } from '@/lib/meeting-pattern';
import { compareCourseCode } from '@/lib/course-code';
import { orThrow } from '@/lib/db/checked';
import { createClient } from '@/lib/supabase/server';
import { ExtractedSyllabusData } from '@/lib/ai/gemini';
import { parseISO, addDays, isAfter } from 'date-fns';
import { daysUntilPhrase } from '@/lib/plural';
export async function POST(request: NextRequest) {
    try {
        const supabase = await createClient();
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError || !user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
        const body = await request.json();
        const { materialId, courseId, extracted, confirmCourseMismatch } = body as {
            materialId: string;
            courseId: string;
            extracted: ExtractedSyllabusData;
            confirmCourseMismatch?: boolean;
        };
        if (!materialId || !courseId || !extracted) {
            return NextResponse.json({ error: 'materialId, courseId, and extracted data are required' }, { status: 400 });
        }
        const { data: material, error: materialError } = await supabase
            .from('materials')
            .select('*')
            .eq('id', materialId)
            .eq('user_id', user.id)
            .eq('course_id', courseId)
            .single();
        if (materialError || !material) {
            return NextResponse.json({ error: 'Material not found or access denied' }, { status: 404 });
        }
        const { data: course } = await supabase
            .from('courses')
            .select('*')
            .eq('id', courseId)
            .single();
        const codeMatch = compareCourseCode(extracted.courseCode, course?.code);
        if (codeMatch === 'mismatch' && !confirmCourseMismatch) {
            return NextResponse.json({
                error: 'course_mismatch',
                message: `This document says it is ${extracted.courseCode}, but you selected ` +
                    `${course?.code}. Importing it will add its assignments and classes to ` +
                    `${course?.code}.`,
                documentCourseCode: extracted.courseCode,
                selectedCourseCode: course?.code ?? null,
            }, { status: 409 });
        }
        const { data: profile } = await supabase
            .from('profiles')
            .select('timezone, semester_start_date')
            .eq('id', user.id)
            .single();
        const semester = semesterWindowFrom(course, profile);
        const skipped: Array<{
            item: string;
            reason: string;
        }> = [];
        const results = {
            assignments: 0,
            quizzes: 0,
            exams: 0,
            tutorials: 0,
            classEvents: 0,
            notifications: 0
        };
        if (extracted.assignments && extracted.assignments.length > 0) {
            for (const assignment of extracted.assignments) {
                try {
                    const dueDateCheck = isPlausibleAcademicDate(assignment.dueDate, semester);
                    if (!dueDateCheck.plausible) {
                        console.warn(`[confirm] skipping assignment with implausible date ${assignment.dueDate}: ${dueDateCheck.reason}`);
                        skipped.push({ item: assignment.dueDate, reason: dueDateCheck.reason! });
                        continue;
                    }
                    const dueDateIso = endOfDayInZone(assignment.dueDate, semester.timezone);
                    const dueDate = parseISO(dueDateIso);
                    const { data: newAssignment, error: assignmentError } = await supabase
                        .from('assignments')
                        .insert({
                        course_id: courseId,
                        user_id: user.id,
                        material_id: materialId,
                        title: assignment.title,
                        description: assignment.description || '',
                        due_date: dueDateIso,
                        priority: 'high',
                        status: 'not_started'
                    })
                        .select()
                        .single();
                    if (assignmentError)
                        throw assignmentError;
                    results.assignments++;
                    const notificationDays = [5, 3, 1];
                    for (const daysBefore of notificationDays) {
                        const notifyDate = addDays(dueDate, -daysBefore);
                        if (isAfter(notifyDate, new Date())) {
                            await orThrow(supabase.from('notifications').insert({
                                user_id: user.id,
                                assignment_id: newAssignment.id,
                                title: `Reminder: ${assignment.title}`,
                                message: `Due ${daysUntilPhrase(daysBefore)}`,
                                notification_type: 'reminder',
                                channel: 'both',
                                scheduled_for: notifyDate.toISOString(),
                                days_until_due: daysBefore,
                                escalation_level: daysBefore === 1 ? 2 : 1
                            }), `reminder for "${assignment.title}" ${daysBefore}d before`);
                            results.notifications++;
                        }
                    }
                }
                catch (error) {
                    console.error('Failed to create assignment:', assignment, error);
                }
            }
        }
        if (extracted.quizzes && extracted.quizzes.length > 0) {
            for (const quiz of extracted.quizzes) {
                try {
                    const quizDateCheck = isPlausibleAcademicDate(quiz.date, semester);
                    if (!quizDateCheck.plausible) {
                        console.warn(`[confirm] skipping quiz with implausible date ${quiz.date}: ${quizDateCheck.reason}`);
                        skipped.push({ item: quiz.date, reason: quizDateCheck.reason! });
                        continue;
                    }
                    const quizDateIso = atTimeInZone(quiz.date, semester.timezone);
                    const quizDate = parseISO(quizDateIso);
                    const { data: newAssignment, error: quizError } = await supabase
                        .from('assignments')
                        .insert({
                        course_id: courseId,
                        user_id: user.id,
                        material_id: materialId,
                        title: quiz.title,
                        due_date: quizDateIso,
                        priority: 'critical',
                        status: 'not_started'
                    })
                        .select()
                        .single();
                    if (quizError)
                        throw quizError;
                    results.quizzes++;
                    const notificationDays = [7, 3, 1];
                    for (const daysBefore of notificationDays) {
                        const notifyDate = addDays(quizDate, -daysBefore);
                        if (isAfter(notifyDate, new Date())) {
                            await orThrow(supabase.from('notifications').insert({
                                user_id: user.id,
                                assignment_id: newAssignment.id,
                                title: `Quiz Alert: ${quiz.title}`,
                                message: `Quiz ${daysUntilPhrase(daysBefore)}`,
                                notification_type: 'reminder',
                                channel: 'both',
                                scheduled_for: notifyDate.toISOString(),
                                days_until_due: daysBefore,
                                escalation_level: 2
                            }), `quiz alert for "${quiz.title}" ${daysBefore}d before`);
                            results.notifications++;
                        }
                    }
                }
                catch (error) {
                    console.error('Failed to create quiz:', quiz, error);
                }
            }
        }
        if (extracted.exams && extracted.exams.length > 0) {
            for (const exam of extracted.exams) {
                try {
                    const examCheck = isPlausibleAcademicDate(exam.date, semester);
                    if (!examCheck.plausible) {
                        console.warn(`[confirm] skipping exam with implausible date ${exam.date}: ${examCheck.reason}`);
                        skipped.push({ item: exam.date, reason: examCheck.reason! });
                        continue;
                    }
                    const examRange = parseTimeRange(exam.time);
                    const examDateIso = atTimeInZone(exam.date, semester.timezone, examRange.start ? toClockString(examRange.start) : undefined);
                    const examDate = parseISO(examDateIso);
                    const { data: newAssignment, error: examError } = await supabase
                        .from('assignments')
                        .insert({
                        course_id: courseId,
                        user_id: user.id,
                        material_id: materialId,
                        title: exam.title,
                        description: exam.time ? `Time: ${exam.time}` : '',
                        due_date: examDateIso,
                        priority: 'critical',
                        status: 'not_started'
                    })
                        .select()
                        .single();
                    if (examError)
                        throw examError;
                    results.exams++;
                    const notificationDays = [14, 7, 3, 1];
                    for (const daysBefore of notificationDays) {
                        const notifyDate = addDays(examDate, -daysBefore);
                        if (isAfter(notifyDate, new Date())) {
                            await orThrow(supabase.from('notifications').insert({
                                user_id: user.id,
                                assignment_id: newAssignment.id,
                                title: `EXAM ALERT: ${exam.title}`,
                                message: `Exam ${daysUntilPhrase(daysBefore)}`,
                                notification_type: 'reminder',
                                channel: 'both',
                                scheduled_for: notifyDate.toISOString(),
                                days_until_due: daysBefore,
                                escalation_level: 3
                            }), `exam alert for "${exam.title}" ${daysBefore}d before`);
                            results.notifications++;
                        }
                    }
                }
                catch (error) {
                    console.error('Failed to create exam:', exam, error);
                }
            }
        }
        if (extracted.tutorials && extracted.tutorials.length > 0) {
            for (const tutorial of extracted.tutorials) {
                try {
                    const tutorialDateCheck = isPlausibleAcademicDate(tutorial.date, semester);
                    if (!tutorialDateCheck.plausible) {
                        console.warn(`[confirm] skipping tutorial with implausible date ${tutorial.date}: ${tutorialDateCheck.reason}`);
                        skipped.push({ item: tutorial.date, reason: tutorialDateCheck.reason! });
                        continue;
                    }
                    const tutorialDateIso = atTimeInZone(tutorial.date, semester.timezone);
                    const tutorialDate = parseISO(tutorialDateIso);
                    const { data: newAssignment } = await supabase
                        .from('assignments')
                        .insert({
                        course_id: courseId,
                        user_id: user.id,
                        material_id: materialId,
                        title: tutorial.title,
                        due_date: tutorialDateIso,
                        priority: 'medium',
                        status: 'not_started'
                    })
                        .select()
                        .single();
                    results.tutorials++;
                }
                catch (error) {
                    console.error('Failed to create tutorial:', tutorial, error);
                }
            }
        }
        const pattern = meetingPatternFrom(extracted.meetingPattern?.days, extracted.meetingPattern?.time);
        const classTime = pattern.start ? toClockString(pattern.start) : undefined;
        const classEndTime = pattern.end ? toClockString(pattern.end) : undefined;
        if (extracted.schedule && extracted.schedule.length > 0) {
            const byWeek = new Map<string, typeof extracted.schedule>();
            const dated: typeof extracted.schedule = [];
            for (const session of extracted.schedule) {
                if (session.weekOf) {
                    const key = session.weekOf.slice(0, 10);
                    const group = byWeek.get(key) ?? [];
                    group.push(session);
                    byWeek.set(key, group);
                }
                else {
                    dated.push(session);
                }
            }
            const placed: {
                item: (typeof extracted.schedule)[number];
                date: string;
            }[] = [];
            for (const [weekOf, sessions] of byWeek) {
                placed.push(...distributeAcrossMeetingDays(sessions, meetingDatesInWeek(weekOf, pattern.days)));
            }
            for (const session of dated) {
                if (session.date)
                    placed.push({ item: session, date: session.date });
                else
                    skipped.push({ item: session.topic, reason: 'no date or week given' });
            }
            for (const { item: session, date } of placed) {
                try {
                    const dates = [date];
                    for (const day of dates) {
                        const check = isPlausibleAcademicDate(day, semester);
                        if (!check.plausible) {
                            console.warn(`[confirm] skipping class session on ${day}: ${check.reason}`);
                            skipped.push({ item: `${session.topic} (${day})`, reason: check.reason! });
                            continue;
                        }
                        const startIso = atTimeInZone(day, semester.timezone, classTime);
                        const endIso = classEndTime
                            ? atTimeInZone(day, semester.timezone, classEndTime)
                            : null;
                        await orThrow(supabase.from('calendar_events').insert({
                            user_id: user.id,
                            course_id: courseId,
                            title: session.topic,
                            description: session.reading ? `Reading: ${session.reading}` : '',
                            event_type: 'class',
                            start_time: startIso,
                            end_time: endIso,
                            is_all_day: false,
                            color: course?.color || '#3B82F6'
                        }), `class event "${session.topic}" on ${day}`);
                        results.classEvents++;
                    }
                }
                catch (error) {
                    console.error('Failed to create class event:', session, error);
                }
            }
        }
        return NextResponse.json({
            success: true,
            results,
            skipped,
            message: `Created ${results.assignments} assignments, ${results.quizzes} quizzes, ` +
                `${results.exams} exams, ${results.tutorials} tutorials, and ` +
                `${results.classEvents} class events.` +
                (skipped.length
                    ? ` Skipped ${skipped.length} item(s) with dates outside this semester — add those manually.`
                    : '')
        });
    }
    catch (error: any) {
        console.error('Confirm API error:', error);
        return NextResponse.json({ error: error.message || 'Failed to create records' }, { status: 500 });
    }
}
