'use client';
import { useState } from 'react';
import { FileText, Calendar, Tag, CheckSquare, Loader2, Sparkles, AlertCircle } from 'lucide-react';
import type { Course } from '@/types/database';
interface ParsedContent {
    dates: Array<{
        date: string;
        description: string;
        type: string;
    }>;
    topics: string[];
    action_items: Array<{
        action: string;
        priority: string;
        deadline?: string;
    }>;
    requirements: string[];
    connections: string[];
    summary: string;
}
interface AnnouncementParserProps {
    courses: Course[];
    onParsed?: (result: ParsedContent, materialId: string) => void;
}
export function AnnouncementParser({ courses, onParsed }: AnnouncementParserProps) {
    const [content, setContent] = useState('');
    const [selectedCourse, setSelectedCourse] = useState('');
    const [title, setTitle] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);
    const [result, setResult] = useState<ParsedContent | null>(null);
    const [error, setError] = useState<string | null>(null);
    const handleParse = async () => {
        if (!content.trim() || !selectedCourse)
            return;
        setIsProcessing(true);
        setError(null);
        setResult(null);
        try {
            const response = await fetch('/api/materials/parse', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    content: content.trim(),
                    courseId: selectedCourse,
                    title: title || undefined,
                    materialType: 'announcement'
                })
            });
            if (!response.ok) {
                throw new Error('Failed to parse content');
            }
            const data = await response.json();
            setResult(data.parsed);
            if (onParsed) {
                onParsed(data.parsed, data.material.id);
            }
        }
        catch (err) {
            setError(err instanceof Error ? err.message : 'An error occurred');
        }
        finally {
            setIsProcessing(false);
        }
    };
    return (<div className="bg-white rounded-lg border shadow-sm">
      <div className="p-4 border-b">
        <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-purple-500"/>
          Parse Announcement
        </h2>
        <p className="text-sm text-gray-500 mt-1">
          Paste a professor&apos;s announcement and I&apos;ll extract dates, topics, and action items
        </p>
      </div>

      <div className="p-4 space-y-4">

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Course
          </label>
          <select value={selectedCourse} onChange={(e) => setSelectedCourse(e.target.value)} className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="">Select a course...</option>
            {courses.map((course) => (<option key={course.id} value={course.id}>
                {course.code ? `${course.code} - ` : ''}{course.name}
              </option>))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Title (optional)
          </label>
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Week 3 Announcement" className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"/>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Announcement Content
          </label>
          <textarea value={content} onChange={(e) => setContent(e.target.value)} placeholder="Paste your professor's announcement here...

Example:
On Tuesday, we will finish the introduction and cover two mathematical tools as preliminary for algorithm design: mathematical induction and counting lattice paths..." rows={8} className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"/>
        </div>

        <button onClick={handleParse} disabled={!content.trim() || !selectedCourse || isProcessing} className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
          {isProcessing ? (<>
              <Loader2 className="w-4 h-4 animate-spin"/>
              Analyzing...
            </>) : (<>
              <Sparkles className="w-4 h-4"/>
              Parse & Extract
            </>)}
        </button>

        {error && (<div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2">
            <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5"/>
            <p className="text-sm text-red-700">{error}</p>
          </div>)}

        {result && (<div className="mt-6 space-y-4 pt-4 border-t">
            <h3 className="font-semibold text-gray-900">Extracted Information</h3>

            {result.summary && (<div className="p-3 bg-blue-50 rounded-lg">
                <p className="text-sm text-blue-800">{result.summary}</p>
              </div>)}

            {result.dates.length > 0 && (<div>
                <h4 className="text-sm font-medium text-gray-700 flex items-center gap-1 mb-2">
                  <Calendar className="w-4 h-4"/>
                  Dates & Deadlines
                </h4>
                <div className="space-y-2">
                  {result.dates.map((date, i) => (<div key={i} className="flex items-center gap-2 p-2 bg-gray-50 rounded-lg">
                      <span className="px-2 py-0.5 text-xs font-medium bg-blue-100 text-blue-700 rounded">
                        {date.type}
                      </span>
                      <span className="font-medium text-sm">{date.date}</span>
                      <span className="text-sm text-gray-600">{date.description}</span>
                    </div>))}
                </div>
              </div>)}

            {result.topics.length > 0 && (<div>
                <h4 className="text-sm font-medium text-gray-700 flex items-center gap-1 mb-2">
                  <Tag className="w-4 h-4"/>
                  Topics
                </h4>
                <div className="flex flex-wrap gap-2">
                  {result.topics.map((topic, i) => (<span key={i} className="px-2 py-1 text-sm bg-purple-100 text-purple-700 rounded-full">
                      {topic}
                    </span>))}
                </div>
              </div>)}

            {result.action_items.length > 0 && (<div>
                <h4 className="text-sm font-medium text-gray-700 flex items-center gap-1 mb-2">
                  <CheckSquare className="w-4 h-4"/>
                  Action Items
                </h4>
                <ul className="space-y-1">
                  {result.action_items.map((item, i) => (<li key={i} className="flex items-start gap-2 text-sm text-gray-600">
                      <span className={`px-1.5 py-0.5 text-xs font-medium rounded ${item.priority === 'high' ? 'bg-red-100 text-red-700' :
                        item.priority === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                            'bg-gray-100 text-gray-600'}`}>
                        {item.priority}
                      </span>
                      <span>{item.action}</span>
                      {item.deadline && (<span className="text-gray-400">by {item.deadline}</span>)}
                    </li>))}
                </ul>
              </div>)}

            {result.requirements.length > 0 && (<div>
                <h4 className="text-sm font-medium text-gray-700 flex items-center gap-1 mb-2">
                  <FileText className="w-4 h-4"/>
                  Requirements
                </h4>
                <ul className="list-disc list-inside text-sm text-gray-600">
                  {result.requirements.map((req, i) => (<li key={i}>{req}</li>))}
                </ul>
              </div>)}

            <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-sm text-green-700">
                Content parsed and saved! Assignments and calendar events have been created automatically.
              </p>
            </div>
          </div>)}
      </div>
    </div>);
}
