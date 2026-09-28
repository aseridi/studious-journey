'use client';
import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { FileText, Loader2, BookOpen, Calendar, CheckSquare, AlertCircle, ListChecks, Sparkles, ArrowRight, Plus, Copy, Check, } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/Button';
import type { Course } from '@/types/database';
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
export default function AnnouncementParserPage() {
    const { user } = useAuth();
    const [courses, setCourses] = useState<Course[]>([]);
    const [selectedCourseId, setSelectedCourseId] = useState('');
    const [content, setContent] = useState('');
    const [isParsing, setIsParsing] = useState(false);
    const [parsedResult, setParsedResult] = useState<ParsedResult | null>(null);
    const [error, setError] = useState('');
    const [copied, setCopied] = useState(false);
    const fetchCourses = useCallback(async () => {
        if (!user)
            return;
        const supabase = createClient();
        const { data } = await supabase
            .from('courses')
            .select('*')
            .eq('user_id', user.id)
            .eq('is_active', true)
            .order('name');
        if (data) {
            setCourses(data);
            if (data.length > 0 && !selectedCourseId) {
                setSelectedCourseId(data[0].id);
            }
        }
    }, [user, selectedCourseId]);
    useEffect(() => {
        fetchCourses();
    }, [fetchCourses]);
    const handleParse = async () => {
        if (!content.trim() || !selectedCourseId)
            return;
        setIsParsing(true);
        setError('');
        setParsedResult(null);
        try {
            const response = await fetch('/api/parse/announcement', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    content: content.trim(),
                    courseId: selectedCourseId,
                }),
            });
            const data = await response.json();
            if (!response.ok) {
                setError(data.error || 'Failed to parse announcement');
                return;
            }
            setParsedResult(data.parsed);
        }
        catch (error) {
            setError('Failed to parse announcement');
        }
        finally {
            setIsParsing(false);
        }
    };
    const copyToClipboard = async (text: string) => {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }
        catch (error) {
            console.error('Failed to copy:', error);
        }
    };
    const createAssignmentFromParsed = (assignment: ParsedAssignment) => {
        const params = new URLSearchParams({
            title: assignment.title,
            courseId: selectedCourseId,
            ...(assignment.dueDate && { dueDate: assignment.dueDate }),
            ...(assignment.priority && { priority: assignment.priority }),
        });
        window.location.href = `/assignments/new?${params.toString()}`;
    };
    return (<div className="max-w-4xl mx-auto space-y-6">

      <div>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Sparkles className="w-6 h-6 text-purple-500"/>
          Announcement Parser
        </h1>
        <p className="text-gray-600 mt-1">
          Paste course announcements to automatically extract assignments, dates, and key information
        </p>
      </div>

      <div className="bg-white rounded-xl border p-6 space-y-4">

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Course
          </label>
          {courses.length > 0 ? (<select value={selectedCourseId} onChange={(e) => setSelectedCourseId(e.target.value)} className="w-full max-w-xs px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
              {courses.map((course) => (<option key={course.id} value={course.id}>
                  {course.code ? `${course.code} - ${course.name}` : course.name}
                </option>))}
            </select>) : (<div className="flex items-center gap-2 text-sm text-gray-500">
              <AlertCircle className="w-4 h-4"/>
              <span>No courses found.</span>
              <Link href="/courses/new" className="text-blue-600 hover:underline">
                Create a course first
              </Link>
            </div>)}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Announcement Content
          </label>
          <textarea value={content} onChange={(e) => setContent(e.target.value)} rows={10} placeholder="Paste your course announcement here...

Example:
Dear students,

Reminder: Assignment 3 is due on March 15th, 2024 at 11:59 PM.

The midterm exam will be held on March 20th in Room 101.

Key topics to review:
- Chapter 5: Data Structures
- Chapter 6: Algorithms
- Lab exercises 1-5

Office hours are available on March 18th from 2-4 PM.

Best regards,
Professor Smith" className="w-full px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm"/>
        </div>

        {error && (<div className="p-3 bg-red-50 text-red-600 rounded-lg text-sm">
            {error}
          </div>)}

        <div className="flex items-center justify-end gap-3">
          <Button variant="outline" onClick={() => {
            setContent('');
            setParsedResult(null);
        }} disabled={!content && !parsedResult}>
            Clear
          </Button>
          <Button onClick={handleParse} disabled={!content.trim() || !selectedCourseId || isParsing} className="gap-2">
            {isParsing ? (<>
                <Loader2 className="w-4 h-4 animate-spin"/>
                Parsing...
              </>) : (<>
                <Sparkles className="w-4 h-4"/>
                Parse Announcement
              </>)}
          </Button>
        </div>
      </div>

      {parsedResult && (<div className="space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">Parsed Results</h2>

          <div className="bg-white rounded-xl border p-4">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-medium text-gray-900 flex items-center gap-2">
                <FileText className="w-4 h-4 text-gray-500"/>
                Summary
              </h3>
              <button onClick={() => copyToClipboard(parsedResult.summary)} className="text-gray-400 hover:text-gray-600">
                {copied ? <Check className="w-4 h-4"/> : <Copy className="w-4 h-4"/>}
              </button>
            </div>
            <p className="text-sm text-gray-600">{parsedResult.summary}</p>
          </div>

          {parsedResult.assignments.length > 0 && (<div className="bg-white rounded-xl border p-4">
              <h3 className="font-medium text-gray-900 flex items-center gap-2 mb-3">
                <CheckSquare className="w-4 h-4 text-blue-500"/>
                Detected Assignments ({parsedResult.assignments.length})
              </h3>
              <div className="space-y-2">
                {parsedResult.assignments.map((assignment, index) => (<div key={index} className="flex items-start justify-between gap-4 p-3 bg-gray-50 rounded-lg">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {assignment.title}
                      </p>
                      {assignment.dueDate && (<p className="text-xs text-gray-500 mt-1">
                          Due: {assignment.dueDate}
                        </p>)}
                    </div>
                    <Button size="sm" variant="outline" onClick={() => createAssignmentFromParsed(assignment)} className="gap-1 flex-shrink-0">
                      <Plus className="w-3 h-3"/>
                      Add
                    </Button>
                  </div>))}
              </div>
            </div>)}

          {parsedResult.events.length > 0 && (<div className="bg-white rounded-xl border p-4">
              <h3 className="font-medium text-gray-900 flex items-center gap-2 mb-3">
                <Calendar className="w-4 h-4 text-green-500"/>
                Detected Events ({parsedResult.events.length})
              </h3>
              <div className="space-y-2">
                {parsedResult.events.map((event, index) => (<div key={index} className="p-3 bg-gray-50 rounded-lg">
                    <p className="text-sm font-medium text-gray-900">
                      {event.title}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      {event.date} {event.time && `at ${event.time}`}
                    </p>
                  </div>))}
              </div>
            </div>)}

          {parsedResult.importantDates.length > 0 && (<div className="bg-white rounded-xl border p-4">
              <h3 className="font-medium text-gray-900 flex items-center gap-2 mb-3">
                <AlertCircle className="w-4 h-4 text-orange-500"/>
                Important Dates ({parsedResult.importantDates.length})
              </h3>
              <div className="space-y-2">
                {parsedResult.importantDates.map((item, index) => (<div key={index} className="p-3 bg-gray-50 rounded-lg">
                    <p className="text-xs font-medium text-orange-600 mb-1">
                      {item.date}
                    </p>
                    <p className="text-sm text-gray-600 line-clamp-2">
                      {item.description}
                    </p>
                  </div>))}
              </div>
            </div>)}

          {parsedResult.keyPoints.length > 0 && (<div className="bg-white rounded-xl border p-4">
              <h3 className="font-medium text-gray-900 flex items-center gap-2 mb-3">
                <ListChecks className="w-4 h-4 text-purple-500"/>
                Key Points ({parsedResult.keyPoints.length})
              </h3>
              <ul className="space-y-2">
                {parsedResult.keyPoints.map((point, index) => (<li key={index} className="flex items-start gap-2 text-sm text-gray-600">
                    <ArrowRight className="w-4 h-4 text-gray-400 flex-shrink-0 mt-0.5"/>
                    <span>{point}</span>
                  </li>))}
              </ul>
            </div>)}

          {parsedResult.assignments.length === 0 &&
                parsedResult.events.length === 0 &&
                parsedResult.importantDates.length === 0 &&
                parsedResult.keyPoints.length === 0 && (<div className="bg-gray-50 rounded-xl border border-dashed p-8 text-center">
                <p className="text-gray-500">
                  No specific assignments, events, or key points detected.
                  The content may be too short or general.
                </p>
              </div>)}
        </div>)}
    </div>);
}
