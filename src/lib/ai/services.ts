import { chatCompletion, jsonCompletion, streamChatCompletion, AICallMetadata } from './deepseek';
import { modelFor } from './models';
import { logAIInteraction, startTimer } from './logger';
import { getChatSystemPrompt, CONTENT_PARSER_PROMPT, getWorkValidatorPrompt, buildStudentContextPrompt, StudentStateContext, CONTEXT_SUMMARY_PROMPT } from './prompts';
import type { Assignment, Material, StudentContext } from '@/types/database';
export interface ChatContext {
    studentState: StudentStateContext;
    ragContext?: string;
    conversationHistory: Array<{
        role: 'user' | 'assistant';
        content: string;
    }>;
}
export async function* streamChat(userMessage: string, context: ChatContext): AsyncGenerator<string, void, unknown> {
    const studentContextPrompt = buildStudentContextPrompt(context.studentState);
    const systemPrompt = getChatSystemPrompt(studentContextPrompt, context.ragContext);
    const messages = [
        { role: 'system' as const, content: systemPrompt },
        ...context.conversationHistory.map(msg => ({
            role: msg.role as 'user' | 'assistant',
            content: msg.content
        })),
        { role: 'user' as const, content: userMessage }
    ];
    const elapsed = startTimer();
    const stream = await streamChatCompletion(messages, {
        model: modelFor('chat'),
        temperature: 0.7,
    }, {
        interactionType: 'chat',
        context: {
            user_id: context.studentState.profile.name,
            history_length: context.conversationHistory.length,
        }
    });
    let fullStreamContent = '';
    for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content;
        if (content) {
            fullStreamContent += content;
            yield content;
        }
    }
    const duration = elapsed();
    logAIInteraction({
        interaction_type: 'chat',
        model: modelFor('chat'),
        messages: [{ role: 'system', content: '[see streaming request log]' }],
        response_content: fullStreamContent,
        duration_ms: duration,
        response_metadata: {
            stream_completed: true,
            response_length: fullStreamContent.length,
        }
    }).catch(() => { });
}
export async function chat(userMessage: string, context: ChatContext): Promise<string> {
    const studentContextPrompt = buildStudentContextPrompt(context.studentState);
    const systemPrompt = getChatSystemPrompt(studentContextPrompt, context.ragContext);
    const messages = [
        { role: 'system' as const, content: systemPrompt },
        ...context.conversationHistory.map(msg => ({
            role: msg.role as 'user' | 'assistant',
            content: msg.content
        })),
        { role: 'user' as const, content: userMessage }
    ];
    const response = await chatCompletion(messages, {
        model: modelFor('chat'),
        temperature: 0.7,
    }, {
        interactionType: 'chat_sync',
        context: {
            history_length: context.conversationHistory.length,
        }
    });
    return response.choices[0]?.message?.content || '';
}
export interface ParsedContent {
    dates: Array<{
        date: string;
        description: string;
        type: 'deadline' | 'exam' | 'class' | 'other';
    }>;
    topics: string[];
    action_items: Array<{
        action: string;
        priority: 'high' | 'medium' | 'low';
        deadline?: string;
    }>;
    requirements: string[];
    connections: string[];
    summary: string;
}
export async function parseAcademicContent(content: string, contextHint?: string): Promise<ParsedContent> {
    const messages = [
        { role: 'system' as const, content: CONTENT_PARSER_PROMPT },
        {
            role: 'user' as const,
            content: `${contextHint ? `Context: ${contextHint}\n\n` : ''}Parse this academic content:\n\n${content}`
        }
    ];
    const result = await jsonCompletion<ParsedContent>(messages, {
        model: modelFor('extraction'),
        temperature: 0.3,
    }, {
        interactionType: 'content_parse',
    });
    return result;
}
export interface ValidationResult {
    is_valid: boolean;
    score: number;
    silence_notifications: boolean;
    feedback: string;
    suggestions: string[];
    detected_topics: string[];
}
export async function validateWorkSubmission(assignment: Assignment, submissionContent: string, submissionType: 'code' | 'text' | 'summary' | 'notes', assignmentBrief?: string | null): Promise<ValidationResult> {
    const systemPrompt = getWorkValidatorPrompt(assignment, assignmentBrief);
    const messages = [
        { role: 'system' as const, content: systemPrompt },
        {
            role: 'user' as const,
            content: `## SUBMISSION TYPE: ${submissionType}

## SUBMITTED WORK:
\`\`\`
${submissionContent}
\`\`\`

Analyze this submission and provide your validation assessment.`
        }
    ];
    const result = await jsonCompletion<ValidationResult>(messages, {
        model: modelFor('validation'),
        temperature: 0.3,
    }, {
        interactionType: 'work_validation',
        context: {
            assignment_id: assignment.id,
            assignment_title: assignment.title,
            submission_type: submissionType,
        }
    });
    result.silence_notifications = result.score >= 0.4;
    return result;
}
export interface ContextUpdateInput {
    recentChatTopics: string[];
    completedAssignments: string[];
    currentStruggles: string[];
    recentGrades?: Array<{
        assignment: string;
        grade: string;
    }>;
}
export async function generateContextSummary(currentContext: StudentContext, updates: ContextUpdateInput): Promise<string> {
    const messages = [
        { role: 'system' as const, content: CONTEXT_SUMMARY_PROMPT },
        {
            role: 'user' as const,
            content: `## CURRENT CONTEXT
Current Week: ${currentContext.current_week}
Struggle Areas: ${currentContext.struggle_areas?.join(', ') || 'None recorded'}
Strength Areas: ${currentContext.strength_areas?.join(', ') || 'None recorded'}
Recent Topics: ${currentContext.recent_topics_studied?.join(', ') || 'None'}

## RECENT UPDATES
Chat Topics: ${updates.recentChatTopics.join(', ') || 'None'}
Completed: ${updates.completedAssignments.join(', ') || 'None'}
Current Struggles: ${updates.currentStruggles.join(', ') || 'None'}
${updates.recentGrades ? `Recent Grades: ${updates.recentGrades.map(g => `${g.assignment}: ${g.grade}`).join(', ')}` : ''}

Generate an updated summary for this student:`
        }
    ];
    const response = await chatCompletion(messages, {
        model: modelFor('summary'),
        temperature: 0.5,
    }, {
        interactionType: 'context_summary',
        context: {
            user_id: currentContext.user_id,
            course_id: currentContext.course_id || undefined,
        }
    });
    return response.choices[0]?.message?.content || currentContext.context_summary || '';
}
export async function extractTopicsFromChat(messages: Array<{
    role: string;
    content: string;
}>): Promise<string[]> {
    const conversationText = messages
        .map(m => `${m.role}: ${m.content}`)
        .join('\n');
    const result = await jsonCompletion<{
        topics: string[];
    }>([
        {
            role: 'system',
            content: 'Extract academic topics discussed in this conversation. Return JSON: {"topics": ["topic1", "topic2"]}'
        },
        {
            role: 'user',
            content: conversationText
        }
    ], {
        temperature: 0.3
    }, {
        interactionType: 'topic_extraction',
    });
    return result.topics || [];
}
export async function detectStruggles(conversationHistory: Array<{
    role: string;
    content: string;
}>, currentStruggles: string[]): Promise<{
    newStruggles: string[];
    resolvedStruggles: string[];
}> {
    const conversationText = conversationHistory
        .slice(-10)
        .map(m => `${m.role}: ${m.content}`)
        .join('\n');
    const result = await jsonCompletion<{
        new_struggles: string[];
        resolved_struggles: string[];
    }>([
        {
            role: 'system',
            content: `Analyze this tutoring conversation to detect:
1. New topics the student seems to struggle with (confusion, repeated questions, explicit statements of difficulty)
2. Topics they previously struggled with but now seem to understand

Current known struggles: ${currentStruggles.join(', ') || 'None'}

Return JSON: {"new_struggles": [...], "resolved_struggles": [...]}`
        },
        {
            role: 'user',
            content: conversationText
        }
    ], {
        temperature: 0.3
    }, {
        interactionType: 'struggle_detection',
    });
    return {
        newStruggles: result.new_struggles || [],
        resolvedStruggles: result.resolved_struggles || []
    };
}
export interface AutoLearnInput {
    conversationHistory: Array<{
        role: string;
        content: string;
    }>;
    currentStudentContext: StudentContext | null;
    sessionId: string;
    userId: string;
    courseId?: string;
}
export async function autoLearnFromChat(input: AutoLearnInput, supabaseClient: any): Promise<void> {
    const { conversationHistory, currentStudentContext, sessionId, userId, courseId } = input;
    if (conversationHistory.length < 2)
        return;
    try {
        const [topics, struggles] = await Promise.all([
            extractTopicsFromChat(conversationHistory).catch(() => [] as string[]),
            detectStruggles(conversationHistory, currentStudentContext?.struggle_areas || []).catch(() => ({ newStruggles: [] as string[], resolvedStruggles: [] as string[] }))
        ]);
        if (topics.length > 0) {
            const existingSession = await supabaseClient
                .from('chat_sessions')
                .select('topics_discussed')
                .eq('id', sessionId)
                .single();
            const existingTopics = existingSession.data?.topics_discussed || [];
            const mergedTopics = [...new Set([...existingTopics, ...topics])];
            await supabaseClient
                .from('chat_sessions')
                .update({
                topics_discussed: mergedTopics,
                updated_at: new Date().toISOString()
            })
                .eq('id', sessionId);
        }
        if (conversationHistory.length >= 4) {
            try {
                const summaryResult = await jsonCompletion<{
                    summary: string;
                }>([
                    {
                        role: 'system',
                        content: 'Summarize this tutoring conversation in 1-2 sentences. Focus on what the student was working on and any key outcomes. Return JSON: {"summary": "..."}'
                    },
                    {
                        role: 'user',
                        content: conversationHistory
                            .slice(-10)
                            .map(m => `${m.role}: ${m.content.slice(0, 300)}`)
                            .join('\n')
                    }
                ], { temperature: 0.3 }, {
                    interactionType: 'session_summary',
                    context: { session_id: sessionId, user_id: userId }
                });
                if (summaryResult.summary) {
                    await supabaseClient
                        .from('chat_sessions')
                        .update({ summary: summaryResult.summary })
                        .eq('id', sessionId);
                }
            }
            catch {
            }
        }
        if (!currentStudentContext) {
            const newContext: any = {
                user_id: userId,
                course_id: courseId || null,
                recent_topics_studied: topics.slice(0, 10),
                struggle_areas: struggles.newStruggles,
                strength_areas: struggles.resolvedStruggles,
                last_study_session: new Date().toISOString(),
                total_study_hours: 0
            };
            await supabaseClient
                .from('student_context')
                .upsert(newContext, { onConflict: 'user_id,course_id' });
        }
        else {
            const updatedStruggles = [
                ...new Set([
                    ...(currentStudentContext.struggle_areas || []),
                    ...struggles.newStruggles
                ])
            ].filter(s => !struggles.resolvedStruggles.includes(s));
            const updatedStrengths = [
                ...new Set([
                    ...(currentStudentContext.strength_areas || []),
                    ...struggles.resolvedStruggles
                ])
            ];
            const updatedTopics = [
                ...new Set([
                    ...topics,
                    ...(currentStudentContext.recent_topics_studied || [])
                ])
            ].slice(0, 15);
            const updates: any = {
                recent_topics_studied: updatedTopics,
                struggle_areas: updatedStruggles,
                strength_areas: updatedStrengths,
                last_study_session: new Date().toISOString(),
                updated_at: new Date().toISOString()
            };
            await supabaseClient
                .from('student_context')
                .update(updates)
                .eq('id', currentStudentContext.id);
            const lastSummaryAge = currentStudentContext.context_summary
                ? (Date.now() - new Date(currentStudentContext.updated_at ?? 0).getTime()) / (1000 * 60 * 60)
                : Infinity;
            if (lastSummaryAge > 24 || !currentStudentContext.context_summary) {
                try {
                    const newSummary = await generateContextSummary({ ...currentStudentContext, ...updates }, {
                        recentChatTopics: topics,
                        completedAssignments: [],
                        currentStruggles: updatedStruggles
                    });
                    if (newSummary) {
                        await supabaseClient
                            .from('student_context')
                            .update({ context_summary: newSummary })
                            .eq('id', currentStudentContext.id);
                    }
                }
                catch {
                }
            }
        }
    }
    catch (error) {
        console.error('Auto-learn error (non-critical):', error);
    }
}
