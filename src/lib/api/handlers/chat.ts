import type { AuthedRequest } from '@/lib/auth/getUser';
import { streamChat, ChatContext, autoLearnFromChat } from '@/lib/ai/services';
import { StudentStateContext, WorkSubmissionSummary, CompletedAssignmentSummary, ChatSessionMemory } from '@/lib/ai/prompts';
import { getCourses, getMaterials, createChatMessage, getChatMessages, createChatSession, updateChatSession, getRecentChatSessionMemory, getRecentWorkSubmissions, getRecentlyCompletedAssignments, getFullStudentContext, getUpcomingAssignmentsDetailed } from '@/lib/supabase/queries';
import { searchMaterialEmbeddings, formatRAGContext } from '@/lib/ai/embeddings';
export async function handleChat(request: Request, auth: AuthedRequest): Promise<Response> {
    const { user, supabase } = auth;
    try {
        const body = await request.json();
        const { message, sessionId: existingSessionId, courseId } = body;
        if (!message) {
            return new Response('Message is required', { status: 400 });
        }
        const [courses, upcomingAssignments, fullContext, profile, recentSessions, recentSubmissions, recentlyCompleted] = await Promise.all([
            getCourses(supabase, user.id),
            getUpcomingAssignmentsDetailed(supabase, user.id, 14),
            getFullStudentContext(supabase, user.id, courseId),
            supabase.from('profiles').select('*').eq('id', user.id).single(),
            getRecentChatSessionMemory(supabase, user.id, {
                courseId: courseId || undefined,
                excludeSessionId: existingSessionId || undefined,
                limit: 5
            }),
            getRecentWorkSubmissions(supabase, user.id, {
                courseId: courseId || undefined,
                limit: 5
            }),
            getRecentlyCompletedAssignments(supabase, user.id, { limit: 5, daysBack: 14 })
        ]);
        const currentCourse = courseId
            ? courses.find(c => c.id === courseId)
            : undefined;
        const recentMaterials = currentCourse
            ? await getMaterials(supabase, currentCourse.id)
            : [];
        let sessionId = existingSessionId;
        let isNewSession = false;
        if (!sessionId) {
            const title = message.length > 50 ? message.substring(0, 47) + '...' : message;
            const session = await createChatSession(supabase, {
                user_id: user.id,
                course_id: courseId || null,
                title,
                topics_discussed: []
            });
            sessionId = session.id;
            isNewSession = true;
        }
        let conversationHistory: Array<{
            role: 'user' | 'assistant';
            content: string;
        }> = [];
        if (!isNewSession) {
            const messages = await getChatMessages(supabase, sessionId);
            conversationHistory = messages
                .filter(m => m.role !== 'system')
                .slice(-20)
                .map(m => ({
                role: m.role as 'user' | 'assistant',
                content: m.content
            }));
        }
        const workSubmissionSummaries: WorkSubmissionSummary[] = (recentSubmissions || []).map((s: any) => ({
            assignment_title: s.assignments?.title || 'Unknown',
            submission_type: s.submission_type,
            is_valid: s.is_valid,
            validation_score: s.validation_score,
            validation_feedback: s.validation_feedback,
            submitted_at: s.submitted_at
        }));
        const completedSummaries: CompletedAssignmentSummary[] = (recentlyCompleted || []).map((a: any) => ({
            title: a.title,
            course_name: a.courses?.name || 'Unknown',
            completed_at: a.completed_at
        }));
        const sessionMemory: ChatSessionMemory[] = (recentSessions || []).map((s: any) => ({
            title: s.title,
            summary: s.summary,
            topics_discussed: s.topics_discussed || [],
            updated_at: s.updated_at
        }));
        const studentState: StudentStateContext = {
            profile: {
                name: profile.data?.full_name || 'Student',
                timezone: profile.data?.timezone || 'America/New_York'
            },
            courses,
            currentCourse,
            studentContext: fullContext.course || fullContext.global || undefined,
            globalContext: fullContext.course ? (fullContext.global || undefined) : undefined,
            upcomingAssignments,
            recentMaterials: recentMaterials.slice(0, 5),
            currentDate: new Date().toLocaleString('en-US', {
                timeZone: profile.data?.timezone || 'America/New_York',
                dateStyle: 'full',
                timeStyle: 'short'
            }),
            recentSessionMemory: sessionMemory,
            recentWorkSubmissions: workSubmissionSummaries,
            recentlyCompleted: completedSummaries
        };
        let ragContext: string | undefined;
        try {
            const ragResults = await searchMaterialEmbeddings(supabase, message, {
                courseId: courseId || undefined,
                limit: 3,
                threshold: 0.65
            });
            if (ragResults.length > 0) {
                ragContext = formatRAGContext(ragResults);
            }
        }
        catch (error) {
            console.warn('RAG search failed, continuing without:', error);
        }
        const chatContext: ChatContext = {
            studentState,
            ragContext,
            conversationHistory
        };
        const userMsg = await createChatMessage(supabase, {
            session_id: sessionId,
            user_id: user.id,
            role: 'user',
            content: message,
            injected_context: studentState as any
        });
        const encoder = new TextEncoder();
        let fullResponse = '';
        const activeStudentContext = fullContext.course || fullContext.global || null;
        const stream = new ReadableStream({
            async start(controller) {
                try {
                    if (isNewSession) {
                        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ sessionId })}\n\n`));
                    }
                    for await (const chunk of streamChat(message, chatContext)) {
                        fullResponse += chunk;
                        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ content: chunk })}\n\n`));
                    }
                    await createChatMessage(supabase, {
                        session_id: sessionId,
                        user_id: user.id,
                        role: 'assistant',
                        content: fullResponse
                    });
                    await updateChatSession(supabase, sessionId, {});
                    const fullConversation = [
                        ...conversationHistory.slice(-4),
                        { role: 'user', content: message },
                        { role: 'assistant', content: fullResponse }
                    ];
                    const autoLearnTimeout = new Promise((_, reject) => setTimeout(() => reject(new Error('Auto-learn timed out')), 10000));
                    Promise.race([
                        autoLearnFromChat({
                            conversationHistory: fullConversation,
                            currentStudentContext: activeStudentContext,
                            sessionId,
                            userId: user.id,
                            courseId: courseId || undefined
                        }, supabase),
                        autoLearnTimeout
                    ]).catch(err => {
                        console.error('Auto-learn background error (non-critical):', err);
                    });
                    controller.enqueue(encoder.encode('data: [DONE]\n\n'));
                    controller.close();
                }
                catch (error) {
                    console.error('Stream error:', error);
                    controller.error(error);
                }
            }
        });
        return new Response(stream, {
            headers: {
                'Content-Type': 'text/event-stream',
                'Cache-Control': 'no-cache',
                'Connection': 'keep-alive',
            },
        });
    }
    catch (error) {
        console.error('Chat API error:', error);
        return new Response('Internal Server Error', { status: 500 });
    }
}
