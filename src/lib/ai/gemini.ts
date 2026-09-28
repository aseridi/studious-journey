import { GoogleGenerativeAI } from '@google/generative-ai';
import { logAIInteraction, startTimer } from './logger';
import { GEMINI_VISION_MODEL } from './models';
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');
export async function analyzeSyllabusDocument(fileBuffer: Buffer, mimeType: string, contextHint?: string): Promise<ExtractedSyllabusData> {
    const elapsed = startTimer();
    const modelName = GEMINI_VISION_MODEL;
    const prompt = `You are analyzing an academic syllabus or schedule document.

${contextHint || ''}

Extract ALL of the following information from this document. Be flexible - syllabi vary greatly in format (tables, lists, paragraphs, etc.):

0a. **Course Code**: the course's own identifier as printed in the document,
   e.g. "ICSI 302/333" or "ICSI 418Y". Copy it verbatim. Omit it if the
   document does not state one - do not infer it from the title.
0b. **Meeting Pattern**: the days and time the class regularly meets. Syllabi
   state this once near the top, e.g. "Class Meeting Time: Tuesday/Thursday
   12:00 - 1:20" or "TTh 01:30 - 02:50 PM". Copy it VERBATIM - do not
   normalise, reformat, or resolve it. It is parsed downstream.
1. **Class Sessions**: Regular class meetings with dates, topics, and readings
2. **Assignments**: Homework/projects with due dates
3. **Quizzes**: Quiz dates and names
4. **Exams**: Exam dates, times, and types (midterm, final, etc.)
5. **Tutorials/Labs**: Tutorial or lab session dates

Return ONLY valid JSON in this exact format (omit sections if not found):
{
  "courseCode": "string, verbatim, e.g. 'ICSI 302/333'. Omit if not stated.",
  "meetingPattern": {
    "days": "string, verbatim from the document, e.g. 'Tuesday/Thursday' or 'TTh'",
    "time": "string, verbatim, e.g. '12:00 - 1:20' or '01:30 - 02:50 PM'"
  },
  "schedule": [
    {
      "date": "YYYY-MM-DD",
      "weekOf": "YYYY-MM-DD, ONLY when the row names a week rather than a day",
      "topic": "string",
      "reading": "string",
      "type": "class"
    }
  ],
  "assignments": [
    {
      "title": "string",
      "dueDate": "YYYY-MM-DD",
      "description": "string (optional)"
    }
  ],
  "quizzes": [
    {
      "title": "string",
      "date": "YYYY-MM-DD"
    }
  ],
  "exams": [
    {
      "title": "string",
      "date": "YYYY-MM-DD",
      "time": "string (optional, e.g., '10:30am - 12:30pm')"
    }
  ],
  "tutorials": [
    {
      "title": "string",
      "date": "YYYY-MM-DD"
    }
  ]
}

IMPORTANT:
- All dates must be in YYYY-MM-DD format, including a full four-digit year
- The date context above tells you today's date and this course's semester
  window. Use it. Do not guess a year.
- If the document shows only "1/22" or "Tuesday", resolve it against the
  semester window above — not against any year you consider likely
- If it says "Week 2" or similar, count weeks from the semester start date
- Every date you return must fall inside the semester window. If you cannot
  place an item inside it, omit the item rather than inventing a date
- Be smart about categorizing items (e.g., "Quiz 1" vs "Assignment 1" vs "Final Exam")

WEEKLY SCHEDULES - this matters, read it carefully:
- Many syllabi list the schedule by WEEK ("Week of 8/31", "Week 3"), not by
  individual class date, because the meeting days are already stated at the top.
- For such a row, set "weekOf" to any date inside that week and LEAVE "date"
  EMPTY. Do NOT pick a day yourself and do NOT emit the row more than once.
  The meeting pattern is applied downstream to place it on the correct days.
- Set "date" only when the document names an actual day for that item.
- Emitting the same topic twice with two guessed dates is wrong. One row per
  schedule row.
- Extract ALL items - don't skip anything
- If a section is empty, include it as an empty array
- Return ONLY the JSON, no additional text`;
    try {
        const model = genAI.getGenerativeModel({ model: modelName });
        const result = await model.generateContent([
            prompt,
            {
                inlineData: {
                    data: fileBuffer.toString('base64'),
                    mimeType: mimeType
                }
            }
        ]);
        const response = result.response;
        const text = response.text();
        const duration = elapsed();
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
            throw new Error('Failed to extract JSON from Gemini response');
        }
        const extracted: ExtractedSyllabusData = JSON.parse(jsonMatch[0]);
        logAIInteraction({
            interaction_type: 'gemini_syllabus',
            model: modelName,
            prompt_text: prompt,
            response_content: text,
            response_metadata: {
                mime_type: mimeType,
                file_size_bytes: fileBuffer.length,
                context_hint: contextHint || null,
                extracted_sections: {
                    schedule_count: extracted.schedule?.length || 0,
                    assignments_count: extracted.assignments?.length || 0,
                    quizzes_count: extracted.quizzes?.length || 0,
                    exams_count: extracted.exams?.length || 0,
                    tutorials_count: extracted.tutorials?.length || 0,
                }
            },
            duration_ms: duration,
        }).catch(() => { });
        return extracted;
    }
    catch (error: any) {
        const duration = elapsed();
        logAIInteraction({
            interaction_type: 'gemini_syllabus',
            model: modelName,
            prompt_text: prompt,
            duration_ms: duration,
            error: error?.message || String(error),
            response_metadata: {
                mime_type: mimeType,
                file_size_bytes: fileBuffer.length,
            }
        }).catch(() => { });
        console.error('Gemini analysis error:', error);
        throw new Error('Failed to analyze document with AI');
    }
}
export interface MeetingPatternHint {
    days?: string | string[];
    time?: string;
}
export interface ExtractedSyllabusData {
    courseCode?: string;
    meetingPattern?: MeetingPatternHint;
    schedule?: ClassSession[];
    assignments?: Assignment[];
    quizzes?: Quiz[];
    exams?: Exam[];
    tutorials?: Tutorial[];
}
export interface ClassSession {
    date?: string;
    weekOf?: string;
    topic: string;
    reading?: string;
    type: 'class';
}
export interface Assignment {
    title: string;
    dueDate: string;
    description?: string;
}
export interface Quiz {
    title: string;
    date: string;
}
export interface Exam {
    title: string;
    date: string;
    time?: string;
}
export interface Tutorial {
    title: string;
    date: string;
}
export async function analyzeMaterialDocument(fileBuffer: Buffer, mimeType: string, materialTitle?: string): Promise<ExtractedMaterialData> {
    const elapsed = startTimer();
    const modelName = GEMINI_VISION_MODEL;
    const prompt = `You are analyzing academic course material (lecture notes, handouts, slides, etc.).

${materialTitle ? `Document title: ${materialTitle}` : ''}

Your task is to extract and organize information from this document to help students study effectively.

Extract the following information:

1. **Key Concepts & Topics**: Main topics, concepts, definitions, theorems, formulas, or principles covered
2. **Study Materials**: Generate flashcards, practice questions, and summaries
3. **Structured Content**: Format and organize the content with proper headings and structure

Return ONLY valid JSON in this exact format:
{
  "keyConcepts": [
    {
      "topic": "string (main topic name)",
      "concepts": ["concept 1", "concept 2"],
      "definitions": [
        {
          "term": "string",
          "definition": "string"
        }
      ],
      "formulas": ["formula 1", "formula 2"],
      "notes": "string (additional important notes about this topic)"
    }
  ],
  "flashcards": [
    {
      "front": "string (question or term)",
      "back": "string (answer or definition)"
    }
  ],
  "practiceQuestions": [
    {
      "question": "string",
      "type": "multiple-choice" | "short-answer" | "problem-solving",
      "answer": "string (correct answer or solution approach)",
      "difficulty": "easy" | "medium" | "hard"
    }
  ],
  "summary": "string (2-3 paragraph summary of the entire content)",
  "structuredContent": "string (formatted content with proper headings, organized sections, cleaned up text)"
}

IMPORTANT:
- Extract ALL key information from the document
- For handwritten notes, do your best to recognize the text (OCR)
- Generate at least 5-10 flashcards if there's enough content
- Create 3-5 practice questions that test understanding
- Structure the content with clear headings (use markdown format with ##, ###)
- If formulas are present, preserve them in LaTeX format when possible
- Return ONLY the JSON, no additional text`;
    try {
        const model = genAI.getGenerativeModel({ model: modelName });
        const result = await model.generateContent([
            prompt,
            {
                inlineData: {
                    data: fileBuffer.toString('base64'),
                    mimeType: mimeType
                }
            }
        ]);
        const response = result.response;
        const text = response.text();
        const duration = elapsed();
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
            throw new Error('Failed to extract JSON from Gemini response');
        }
        const extracted: ExtractedMaterialData = JSON.parse(jsonMatch[0]);
        logAIInteraction({
            interaction_type: 'gemini_material',
            model: modelName,
            prompt_text: prompt,
            response_content: text,
            response_metadata: {
                mime_type: mimeType,
                file_size_bytes: fileBuffer.length,
                material_title: materialTitle || null,
                extracted_counts: {
                    key_concepts: extracted.keyConcepts?.length || 0,
                    flashcards: extracted.flashcards?.length || 0,
                    practice_questions: extracted.practiceQuestions?.length || 0,
                }
            },
            duration_ms: duration,
        }).catch(() => { });
        return extracted;
    }
    catch (error: any) {
        const duration = elapsed();
        logAIInteraction({
            interaction_type: 'gemini_material',
            model: modelName,
            prompt_text: prompt,
            duration_ms: duration,
            error: error?.message || String(error),
            response_metadata: {
                mime_type: mimeType,
                file_size_bytes: fileBuffer.length,
            }
        }).catch(() => { });
        console.error('Gemini material analysis error:', error);
        throw new Error('Failed to analyze material with AI');
    }
}
export interface ExtractedMaterialData {
    keyConcepts: KeyConcept[];
    flashcards: Flashcard[];
    practiceQuestions: PracticeQuestion[];
    summary: string;
    structuredContent: string;
}
export interface KeyConcept {
    topic: string;
    concepts: string[];
    definitions?: Definition[];
    formulas?: string[];
    notes?: string;
}
export interface Definition {
    term: string;
    definition: string;
}
export interface Flashcard {
    front: string;
    back: string;
}
export interface PracticeQuestion {
    question: string;
    type: 'multiple-choice' | 'short-answer' | 'problem-solving';
    answer: string;
    difficulty: 'easy' | 'medium' | 'hard';
}
