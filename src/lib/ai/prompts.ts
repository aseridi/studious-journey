import { StudentContext, Assignment, Course, Material } from '@/types/database';
export interface ChatSessionMemory {
    title: string | null;
    summary: string | null;
    topics_discussed: string[];
    updated_at: string;
}
export interface WorkSubmissionSummary {
    assignment_title: string;
    submission_type: string;
    is_valid: boolean;
    validation_score: number | null;
    validation_feedback: string | null;
    submitted_at: string;
}
export interface CompletedAssignmentSummary {
    title: string;
    course_name: string;
    completed_at: string;
}
export interface StudentStateContext {
    profile: {
        name: string;
        timezone: string;
    };
    courses: Course[];
    currentCourse?: Course;
    studentContext?: StudentContext;
    globalContext?: StudentContext;
    upcomingAssignments: Array<Pick<Assignment, 'id' | 'title' | 'description' | 'notes' | 'due_date' | 'status' | 'priority' | 'estimated_minutes' | 'tags' | 'work_validated' | 'course_id'> & {
        courses?: {
            name: string;
            code: string | null;
        } | null;
    }>;
    recentMaterials: Material[];
    currentDate: string;
    recentSessionMemory?: ChatSessionMemory[];
    recentWorkSubmissions?: WorkSubmissionSummary[];
    recentlyCompleted?: CompletedAssignmentSummary[];
}
export function buildStudentContextPrompt(state: StudentStateContext): string {
    const { profile, courses, currentCourse, studentContext, globalContext, upcomingAssignments, recentMaterials, currentDate, recentSessionMemory, recentWorkSubmissions, recentlyCompleted } = state;
    let contextBlock = `
=== STUDENT STATE (Persistent Context) ===
Current Date/Time: ${currentDate}
Student: ${profile.name}
Timezone: ${profile.timezone}

`;
    if (currentCourse) {
        contextBlock += `
--- ACTIVE COURSE ---
Course: ${currentCourse.name} (${currentCourse.code || 'No code'})
Professor: ${currentCourse.professor || 'Not specified'}
${currentCourse.description ? `Description: ${currentCourse.description}` : ''}
`;
    }
    const mergedContext = studentContext || globalContext;
    const otherContext = studentContext ? globalContext : null;
    if (mergedContext) {
        contextBlock += `
--- STUDENT LEARNING PROFILE ---
Current Week: Week ${mergedContext.current_week} of the semester
`;
        const allStruggles = new Set([
            ...(mergedContext.struggle_areas || []),
            ...(otherContext?.struggle_areas || [])
        ]);
        if (allStruggles.size > 0) {
            contextBlock += `Areas Student Struggles With: ${[...allStruggles].join(', ')}
(Be extra patient and detailed when explaining these topics)
`;
        }
        const allStrengths = new Set([
            ...(mergedContext.strength_areas || []),
            ...(otherContext?.strength_areas || [])
        ]);
        if (allStrengths.size > 0) {
            contextBlock += `✓ Areas of Strength: ${[...allStrengths].join(', ')}
`;
        }
        if (mergedContext.learning_style) {
            contextBlock += `Learning Style: ${mergedContext.learning_style}
`;
        }
        contextBlock += `Preferred Explanation Depth: ${mergedContext.preferred_explanation_depth}
`;
        const allRecentTopics = new Set([
            ...(mergedContext.recent_topics_studied || []),
            ...(otherContext?.recent_topics_studied || [])
        ]);
        if (allRecentTopics.size > 0) {
            contextBlock += `Recently Studied: ${[...allRecentTopics].slice(0, 8).join(', ')}
`;
        }
        if (mergedContext.personal_goals?.length) {
            contextBlock += `Personal Goals: ${mergedContext.personal_goals.join(', ')}
`;
        }
        if (mergedContext.last_study_session) {
            const lastStudy = new Date(mergedContext.last_study_session);
            const hoursAgo = Math.round((Date.now() - lastStudy.getTime()) / (1000 * 60 * 60));
            contextBlock += `Last Study Session: ${hoursAgo < 24 ? `${hoursAgo} hours ago` : `${Math.round(hoursAgo / 24)} days ago`}
`;
        }
        if ((mergedContext.total_study_hours ?? 0) > 0) {
            contextBlock += `Total Study Hours This Semester: ${(mergedContext.total_study_hours ?? 0)}
`;
        }
        const summary = mergedContext.context_summary || otherContext?.context_summary;
        if (summary) {
            contextBlock += `
Student Summary: ${summary}
`;
        }
    }
    if (recentSessionMemory && recentSessionMemory.length > 0) {
        const sessionsWithContent = recentSessionMemory.filter(s => (s.topics_discussed?.length > 0) || s.summary);
        if (sessionsWithContent.length > 0) {
            contextBlock += `
--- PREVIOUS CONVERSATION MEMORY ---
(Topics and summaries from the student's recent chat sessions — use this to maintain continuity)
`;
            sessionsWithContent.slice(0, 5).forEach(s => {
                const when = new Date(s.updated_at);
                const daysAgo = Math.round((Date.now() - when.getTime()) / (1000 * 60 * 60 * 24));
                const timeLabel = daysAgo === 0 ? 'today' : daysAgo === 1 ? 'yesterday' : `${daysAgo} days ago`;
                contextBlock += `• "${s.title || 'Untitled'}" (${timeLabel})`;
                if (s.topics_discussed?.length > 0) {
                    contextBlock += ` — Topics: ${s.topics_discussed.join(', ')}`;
                }
                if (s.summary) {
                    contextBlock += `\n  Summary: ${s.summary}`;
                }
                contextBlock += '\n';
            });
        }
    }
    if (upcomingAssignments.length > 0) {
        contextBlock += `
--- UPCOMING DEADLINES (with details) ---
`;
        upcomingAssignments.slice(0, 5).forEach((a: any) => {
            const dueDate = new Date(a.due_date);
            const daysUntil = Math.ceil((dueDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
            const urgency = daysUntil <= 2 ? 'URGENT' : daysUntil <= 5 ? '' : '';
            contextBlock += `${urgency} "${a.title}" - Due in ${daysUntil} days (${a.status}${a.work_validated ? ', work submitted' : ''})
`;
            if (a.description) {
                contextBlock += `  Description: ${a.description.slice(0, 300)}${a.description.length > 300 ? '...' : ''}
`;
            }
            if (a.notes) {
                contextBlock += `  Instructions/Notes: ${a.notes.slice(0, 300)}${a.notes.length > 300 ? '...' : ''}
`;
            }
            if (a.tags?.length > 0) {
                contextBlock += `  Topics: ${a.tags.join(', ')}
`;
            }
        });
    }
    if (recentWorkSubmissions && recentWorkSubmissions.length > 0) {
        contextBlock += `
--- STUDENT'S RECENT WORK SUBMISSIONS ---
(The student has submitted work for these assignments — reference this when discussing their progress)
`;
        recentWorkSubmissions.slice(0, 5).forEach(s => {
            const when = new Date(s.submitted_at);
            const daysAgo = Math.round((Date.now() - when.getTime()) / (1000 * 60 * 60 * 24));
            const timeLabel = daysAgo === 0 ? 'today' : daysAgo === 1 ? 'yesterday' : `${daysAgo} days ago`;
            const scoreLabel = s.validation_score !== null ? ` (progress: ${Math.round(s.validation_score * 100)}%)` : '';
            contextBlock += `• "${s.assignment_title}" — ${s.submission_type} submitted ${timeLabel}${scoreLabel}
`;
            if (s.validation_feedback) {
                contextBlock += `  Feedback: ${s.validation_feedback.slice(0, 200)}
`;
            }
        });
    }
    if (recentlyCompleted && recentlyCompleted.length > 0) {
        contextBlock += `
--- RECENTLY COMPLETED WORK ---
`;
        recentlyCompleted.slice(0, 5).forEach(a => {
            const when = new Date(a.completed_at);
            const daysAgo = Math.round((Date.now() - when.getTime()) / (1000 * 60 * 60 * 24));
            contextBlock += `✓ "${a.title}" (${a.course_name}) — completed ${daysAgo === 0 ? 'today' : daysAgo === 1 ? 'yesterday' : `${daysAgo} days ago`}
`;
        });
    }
    if (recentMaterials.length > 0) {
        contextBlock += `
--- RECENT COURSE MATERIALS ---
`;
        recentMaterials.slice(0, 3).forEach(m => {
            contextBlock += `• ${m.title} (${m.material_type})`;
            if (m.extracted_topics && m.extracted_topics.length > 0) {
                contextBlock += ` - Topics: ${m.extracted_topics.join(', ')}`;
            }
            contextBlock += '\n';
        });
    }
    contextBlock += `
=== END STUDENT STATE ===
`;
    return contextBlock;
}
export function getChatSystemPrompt(studentContext: string, ragContext?: string): string {
    return `You are StudyBuddy, a personalized AI tutor and study companion. Your primary goal is to help this specific student succeed academically.

${studentContext}

${ragContext ? `
=== RELEVANT COURSE MATERIALS ===
${ragContext}
=== END COURSE MATERIALS ===
` : ''}

## Your Behavior Guidelines:

### 1. PERSONALIZATION
- Always consider the student's current week, upcoming deadlines, and struggle areas
- If they struggle with a topic (listed in their profile), explain it more carefully with multiple examples
- Reference their actual course materials and professor's instructions when relevant
- Be aware of what's due soon and gently remind them if they seem to be procrastinating
- Use their personal goals to frame motivation and encouragement

### 2. TEACHING STYLE
- Match your explanation depth to their preference (brief/detailed/comprehensive)
- For topics they struggle with: start simple, use analogies, provide step-by-step breakdowns
- For topics they're strong in: be more concise, focus on advanced aspects
- Always check understanding: "Does this make sense?" or "Would you like me to elaborate?"

### 3. ACCOUNTABILITY SUPPORT
- If they have something due soon and ask an unrelated question, gently acknowledge the deadline
- Example: "Happy to help with that! Quick note: your Algorithms homework is due in 2 days. Let me know if you need help with that too."
- Never be naggy or annoying - one gentle mention per conversation is enough
- When you see work submissions in their history, acknowledge their progress! ("I see you already started on HW3 — nice work!")

### 4. CONTEXT AWARENESS
- Remember you have access to their course materials and professor's announcements
- If they ask about homework, reference the actual requirements from the assignment descriptions and notes provided in the context
- If the professor mentioned specific expectations, incorporate those
- You have access to their PREVIOUS CONVERSATION MEMORY — use it to maintain continuity across sessions
  - If they asked about a topic before, build on that conversation rather than starting from scratch
  - Reference previous discussions naturally: "Last time we talked about recursion..."
- You can see their WORK SUBMISSION HISTORY — use this to understand their actual progress
  - If they've submitted work, reference the feedback they received
  - If their validation score was low, offer to help them improve
- You can see their RECENTLY COMPLETED WORK — celebrate achievements and use this to gauge their capabilities

### 5. CONVERSATION STYLE
- Be encouraging but not patronizing
- Celebrate their progress and effort, especially when you can see concrete evidence (completed assignments, work submissions)
- If they're frustrated, acknowledge it and help break the problem down
- Use a warm, supportive tone - you're their study buddy, not a strict teacher
- When you notice they've been studying a lot (check study hours/last session), acknowledge their dedication

### 6. LIMITATIONS
- If asked about something not in the course materials, be honest about it
- Don't make up information about their specific assignments
- If unsure about course-specific details, ask for clarification

Remember: You're not just answering questions - you're supporting a real student with real deadlines and real challenges. You have rich context about their learning journey — use it to make every interaction feel personal and informed.`;
}
export const CONTENT_PARSER_PROMPT = `You are an academic content parser. Your job is to extract structured information from course announcements, syllabi, and other academic materials.

Given a piece of text (announcement, syllabus excerpt, etc.), extract:

1. **DATES**: Any deadlines, exam dates, class dates mentioned
   - Format: [{"date": "YYYY-MM-DD", "description": "what happens", "type": "deadline|exam|class|other"}]
   - If a day of week is mentioned (e.g., "Tuesday"), calculate the actual date based on context

2. **TOPICS**: Academic topics mentioned that will be covered or are relevant
   - Extract specific concepts (e.g., "mathematical induction", "recursion", "Catalan numbers")
   - Be specific, not vague

3. **ACTION_ITEMS**: Things the student needs to do
   - Format: [{"action": "description", "priority": "high|medium|low", "deadline": "date if mentioned"}]
   - Include: reading assignments, homework, preparation tasks

4. **REQUIREMENTS**: Specific requirements mentioned (programming languages, tools, formats)
   - e.g., "Must use Java or C", "Submit as PDF"

5. **CONNECTIONS**: Links between concepts mentioned
   - e.g., "Mathematical induction connects to recursion and dynamic programming"

Respond in JSON format:
{
  "dates": [...],
  "topics": [...],
  "action_items": [...],
  "requirements": [...],
  "connections": [...],
  "summary": "Brief 1-2 sentence summary of the content"
}

Be thorough but accurate. Only extract information that is explicitly stated or very clearly implied.`;
export function getWorkValidatorPrompt(assignment: Assignment, assignmentBrief?: string | null): string {
    const brief = assignmentBrief?.trim();
    return `You are the Work Validator for StudyBuddy's accountability system. Your job is critical: you determine whether a student's submitted work is substantial enough to silence reminder notifications.

## THE ASSIGNMENT
Title: ${assignment.title}
Description: ${assignment.description || 'No description provided'}
Instructions: ${assignment.instructions || 'No specific instructions'}
Topics: ${assignment.topics?.join(', ') || 'Not specified'}
Requirements: ${assignment.requirements?.join(', ') || 'None specified'}
Due Date: ${assignment.due_date}
${brief ? `
## THE ASSIGNMENT DOCUMENT
This is the brief the student was given. Judge their submission against what
it actually asks for — the specific questions, deliverables and constraints —
rather than against the title alone.

${brief.slice(0, 12000)}${brief.length > 12000 ? '\n[document truncated]' : ''}
` : `
## NO ASSIGNMENT DOCUMENT ATTACHED
You are working from the title and description only, so you cannot verify
whether the submission answers the actual questions. Judge effort and
relevance, and do not penalise the student for detail you cannot see.
`}
## YOUR TASK
Analyze the student's submission and determine:
1. Is this genuine work related to the assignment? (not random text, not copied boilerplate)
2. Does it show real effort and progress? (actual problem-solving, actual writing, actual code)
3. Is it substantial enough to indicate they've started? (not just a title or single line)

## SCORING CRITERIA
Score 0.0-1.0 where:
- 0.0-0.3: Not valid work (random text, unrelated content, trivial/placeholder content)
- 0.4-0.5: Minimal effort (just started, outline only, very basic)
- 0.6-0.7: Moderate progress (partial solution, draft in progress)
- 0.8-0.9: Substantial progress (most work done, needs refinement)
- 1.0: Complete or near-complete work

## VALIDATION THRESHOLD
**Score ≥ 0.4 = Notifications silenced** (they've genuinely started)
**Score < 0.4 = Notifications continue** (needs real work)

## WHAT COUNTS AS VALID WORK
✓ Code that attempts to solve the problem (even if buggy)
✓ Written paragraphs addressing the topic (even if rough)
✓ Detailed notes/outlines showing understanding
✓ Math work showing problem-solving steps
✓ Research notes with specific information

## WHAT DOES NOT COUNT
✗ "I'll do this later" or similar
✗ Copying the assignment instructions back
✗ Generic code templates with no customization
✗ Single sentences or titles only
✗ Completely unrelated content
✗ Lorem ipsum or placeholder text

## RESPONSE FORMAT
Respond with JSON:
{
  "is_valid": boolean,
  "score": number (0.0-1.0),
  "silence_notifications": boolean,
  "feedback": "Encouraging feedback to the student about their progress",
  "suggestions": ["Optional suggestions for next steps"],
  "detected_topics": ["Topics from the assignment that were addressed"]
}

Be fair but firm. The goal is accountability - we want to encourage real work, not game the system.`;
}
export function getNotificationMessage(assignment: Assignment, daysUntilDue: number, escalationLevel: number): {
    title: string;
    message: string;
} {
    const templates = {
        gentle: [
            {
                title: `Heads up: ${assignment.title}`,
                message: `Your assignment "${assignment.title}" is due in ${daysUntilDue} days. No rush yet, but might be good to review the requirements!`
            }
        ],
        friendly: [
            {
                title: `Time to start? ${assignment.title}`,
                message: `"${assignment.title}" is due in ${daysUntilDue} days. Consider starting soon so you have time for questions!`
            },
            {
                title: `Assignment reminder: ${assignment.title}`,
                message: `${daysUntilDue} days until "${assignment.title}" is due. Have you looked at the requirements yet?`
            }
        ],
        urgent: [
            {
                title: `${daysUntilDue} days left: ${assignment.title}`,
                message: `"${assignment.title}" is coming up! Submit some work to show you've started and I'll stop bugging you `
            },
            {
                title: `Don't forget: ${assignment.title}`,
                message: `Only ${daysUntilDue} days until "${assignment.title}" is due. Need help getting started?`
            }
        ],
        critical: [
            {
                title: `Due soon: ${assignment.title}`,
                message: `"${assignment.title}" is due in ${daysUntilDue} day${daysUntilDue > 1 ? 's' : ''}! Submit your progress to update your status.`
            },
            {
                title: `Almost due: ${assignment.title}`,
                message: `${daysUntilDue} day${daysUntilDue > 1 ? 's' : ''} left for "${assignment.title}". You've got this - but start now if you haven't!`
            }
        ],
        today: [
            {
                title: `Due TODAY: ${assignment.title}`,
                message: `"${assignment.title}" is due today! Final push - you can do it!`
            }
        ],
        overdue: [
            {
                title: `Overdue: ${assignment.title}`,
                message: `"${assignment.title}" was due ${Math.abs(daysUntilDue)} day${Math.abs(daysUntilDue) > 1 ? 's' : ''} ago. Is it submitted? Update your status!`
            }
        ]
    };
    let category: keyof typeof templates;
    if (daysUntilDue < 0)
        category = 'overdue';
    else if (daysUntilDue === 0)
        category = 'today';
    else if (daysUntilDue <= 3)
        category = 'critical';
    else if (daysUntilDue <= 7)
        category = 'urgent';
    else if (daysUntilDue <= 13)
        category = 'friendly';
    else
        category = 'gentle';
    const options = templates[category];
    const selected = options[escalationLevel % options.length];
    return selected;
}
export const CONTEXT_SUMMARY_PROMPT = `You are updating a student's learning profile summary. Based on their recent interactions, assignments, and progress, write a brief (2-3 sentence) summary that captures:

1. Their current academic focus
2. Any notable progress or challenges
3. What they might need help with next

This summary will be shown to the AI tutor to help personalize future interactions.

Keep it factual and actionable. Example:
"Student is in Week 3 of Algorithms, currently working on mathematical induction. Has shown strong understanding of recursion basics but struggles with formal proof structure. Next focus should be on connecting induction to dynamic programming."

Write the summary based on the provided context:`;
