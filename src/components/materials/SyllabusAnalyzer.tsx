'use client';
import { useState, useRef } from 'react';
import { Upload, Loader2, CheckCircle, AlertCircle, Calendar, ClipboardList, BookOpen, FileText, Sparkles, ChevronDown, ChevronUp, } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';
import type { Course } from '@/types/database';
import type { ExtractedSyllabusData } from '@/lib/ai/gemini';
import { compareCourseCode } from '@/lib/course-code';
interface SyllabusAnalyzerProps {
    courses: Course[];
    onComplete?: () => void;
}
type AnalysisStep = 'upload' | 'analyzing' | 'preview' | 'creating' | 'done';
export function SyllabusAnalyzer({ courses, onComplete }: SyllabusAnalyzerProps) {
    const [step, setStep] = useState<AnalysisStep>('upload');
    const [selectedCourseId, setSelectedCourseId] = useState(courses[0]?.id || '');
    const [file, setFile] = useState<File | null>(null);
    const [materialId, setMaterialId] = useState<string>('');
    const [extracted, setExtracted] = useState<ExtractedSyllabusData | null>(null);
    const [error, setError] = useState<string>('');
    const [summary, setSummary] = useState<any>(null);
    const [results, setResults] = useState<any>(null);
    const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set());
    const [courseMismatch, setCourseMismatch] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const toggleSection = (section: string) => {
        const newExpanded = new Set(expandedSections);
        if (newExpanded.has(section)) {
            newExpanded.delete(section);
        }
        else {
            newExpanded.add(section);
        }
        setExpandedSections(newExpanded);
    };
    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFile = e.target.files?.[0];
        if (selectedFile) {
            setFile(selectedFile);
            setError('');
        }
    };
    const handleUploadAndAnalyze = async () => {
        if (!file || !selectedCourseId)
            return;
        try {
            setStep('analyzing');
            setError('');
            const formData = new FormData();
            formData.append('file', file);
            formData.append('courseId', selectedCourseId);
            formData.append('type', 'syllabus');
            const uploadRes = await fetch('/api/materials/upload', {
                method: 'POST',
                body: formData,
            });
            if (!uploadRes.ok) {
                const data = await uploadRes.json();
                throw new Error(data.error || 'Upload failed');
            }
            const { material } = await uploadRes.json();
            setMaterialId(material.id);
            const analyzeRes = await fetch('/api/materials/analyze', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    materialId: material.id,
                    courseId: selectedCourseId,
                }),
            });
            if (!analyzeRes.ok) {
                const data = await analyzeRes.json();
                throw new Error(data.error || 'Analysis failed');
            }
            const { extracted: extractedData, summary: summaryData } = await analyzeRes.json();
            setExtracted(extractedData);
            setSummary(summaryData);
            setStep('preview');
            setExpandedSections(new Set());
        }
        catch (err: any) {
            setError(err.message);
            setStep('upload');
        }
    };
    const handleConfirm = async (confirmCourseMismatch = false) => {
        if (!extracted || !materialId)
            return;
        try {
            setStep('creating');
            setError('');
            setCourseMismatch(null);
            const confirmRes = await fetch('/api/materials/confirm', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    materialId,
                    courseId: selectedCourseId,
                    extracted,
                    confirmCourseMismatch,
                }),
            });
            if (!confirmRes.ok) {
                const data = await confirmRes.json();
                if (confirmRes.status === 409 && data.error === 'course_mismatch') {
                    setCourseMismatch(data.message);
                    setStep('preview');
                    return;
                }
                throw new Error(data.error || 'Failed to create records');
            }
            const { results: createdResults } = await confirmRes.json();
            setResults(createdResults);
            setStep('done');
        }
        catch (err: any) {
            setError(err.message);
            setStep('preview');
        }
    };
    const reset = () => {
        setStep('upload');
        setFile(null);
        setMaterialId('');
        setExtracted(null);
        setSummary(null);
        setResults(null);
        setError('');
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
        onComplete?.();
    };
    if (step === 'upload') {
        return (<div className="space-y-6">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-blue-100 mb-4">
            <Sparkles className="w-8 h-8 text-blue-600"/>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Analyze Syllabus with AI</h2>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Upload your course syllabus and let AI automatically extract assignments, quizzes, exams, and
            class schedules. Everything will be added to your calendar with smart notifications!
          </p>
        </div>

        <div className="bg-white rounded-xl border p-6 space-y-4">

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Select Course</label>
            <select value={selectedCourseId} onChange={(e) => setSelectedCourseId(e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
              {courses.map((course) => (<option key={course.id} value={course.id}>
                  {course.code ? `${course.code} - ${course.name}` : course.name}
                </option>))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Upload Syllabus</label>
            <div onClick={() => fileInputRef.current?.click()} className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition-all">
              <input ref={fileInputRef} type="file" accept=".pdf,.png,.jpg,.jpeg,.docx,.doc" onChange={handleFileSelect} className="hidden"/>
              {file ? (<div className="flex items-center justify-center gap-3">
                  <FileText className="w-8 h-8 text-blue-600"/>
                  <div className="text-left">
                    <p className="font-medium text-gray-900">{file.name}</p>
                    <p className="text-sm text-gray-500">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                  </div>
                </div>) : (<>
                  <Upload className="w-10 h-10 text-gray-400 mx-auto mb-3"/>
                  <p className="text-sm font-medium text-gray-900">Click to upload syllabus</p>
                  <p className="text-xs text-gray-500 mt-1">PDF, Image, or Word document</p>
                </>)}
            </div>
          </div>

          {error && (<div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
              <AlertCircle className="w-4 h-4 flex-shrink-0"/>
              {error}
            </div>)}

          <Button onClick={handleUploadAndAnalyze} disabled={!file || !selectedCourseId} className="w-full gap-2" size="lg">
            <Sparkles className="w-5 h-5"/>
            Analyze with AI
          </Button>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-blue-800">
          <p className="font-medium mb-1">What AI will extract:</p>
          <ul className="space-y-1 ml-4">
            <li>• Assignment deadlines</li>
            <li>• Quiz and exam dates</li>
            <li>• Class schedule and topics</li>
            <li>• Tutorial sessions</li>
          </ul>
        </div>
      </div>);
    }
    if (step === 'analyzing') {
        return (<div className="text-center py-16">
        <Loader2 className="w-16 h-16 text-blue-600 animate-spin mx-auto mb-4"/>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">Analyzing your syllabus...</h3>
        <p className="text-gray-600">This usually takes 5-10 seconds</p>
      </div>);
    }
    const selectedCourse = courses.find(c => c.id === selectedCourseId);
    if (step === 'preview' && extracted && summary) {
        return (<div className="space-y-6">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-100 mb-4">
            <CheckCircle className="w-8 h-8 text-green-600"/>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Analysis Complete!</h2>
          <p className="text-gray-600">
            Found {summary.totalItems} items. Review below and click confirm to create everything.
          </p>

          <p className="mt-3 text-sm">
            {extracted.courseCode ? (<span className={compareCourseCode(extracted.courseCode, selectedCourse?.code) === 'mismatch'
                    ? 'inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 font-medium text-amber-900'
                    : 'text-gray-500'}>
                {compareCourseCode(extracted.courseCode, selectedCourse?.code) === 'mismatch' && (<AlertCircle className="w-4 h-4"/>)}
                Document says <strong>{extracted.courseCode}</strong>
                {selectedCourse?.code ? <> · importing into <strong>{selectedCourse.code}</strong></> : null}
              </span>) : (<span className="text-gray-400">
                This document does not state a course code, so it cannot be checked against
                the course you picked.
              </span>)}
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="bg-white rounded-lg border p-4 text-center">
            <ClipboardList className="w-6 h-6 text-blue-600 mx-auto mb-2"/>
            <p className="text-2xl font-bold text-gray-900">{summary.totalAssignments}</p>
            <p className="text-sm text-gray-600">Assignments</p>
          </div>
          <div className="bg-white rounded-lg border p-4 text-center">
            <FileText className="w-6 h-6 text-yellow-600 mx-auto mb-2"/>
            <p className="text-2xl font-bold text-gray-900">{summary.totalQuizzes}</p>
            <p className="text-sm text-gray-600">Quizzes</p>
          </div>
          <div className="bg-white rounded-lg border p-4 text-center">
            <AlertCircle className="w-6 h-6 text-red-600 mx-auto mb-2"/>
            <p className="text-2xl font-bold text-gray-900">{summary.totalExams}</p>
            <p className="text-sm text-gray-600">Exams</p>
          </div>
          <div className="bg-white rounded-lg border p-4 text-center">
            <BookOpen className="w-6 h-6 text-purple-600 mx-auto mb-2"/>
            <p className="text-2xl font-bold text-gray-900">{summary.totalTutorials}</p>
            <p className="text-sm text-gray-600">Tutorials</p>
          </div>
          <div className="bg-white rounded-lg border p-4 text-center">
            <Calendar className="w-6 h-6 text-green-600 mx-auto mb-2"/>
            <p className="text-2xl font-bold text-gray-900">{summary.totalClassSessions}</p>
            <p className="text-sm text-gray-600">Classes</p>
          </div>
        </div>

        <div className="space-y-3">

          {extracted.assignments && extracted.assignments.length > 0 && (<div className="bg-white rounded-lg border overflow-hidden">
              <button onClick={() => toggleSection('assignments')} className="w-full flex items-center justify-between p-4 hover:bg-gray-50">
                <div className="flex items-center gap-3">
                  <ClipboardList className="w-5 h-5 text-blue-600"/>
                  <span className="font-medium text-gray-900">
                    Assignments ({extracted.assignments.length})
                  </span>
                </div>
                {expandedSections.has('assignments') ? (<ChevronUp className="w-5 h-5 text-gray-400"/>) : (<ChevronDown className="w-5 h-5 text-gray-400"/>)}
              </button>
              {expandedSections.has('assignments') && (<div className="border-t divide-y">
                  {extracted.assignments.map((assignment, idx) => (<div key={idx} className="p-4 flex justify-between items-start">
                      <div>
                        <p className="font-medium text-gray-900">{assignment.title}</p>
                        {assignment.description && (<p className="text-sm text-gray-600 mt-1">{assignment.description}</p>)}
                      </div>
                      <span className="text-sm text-gray-500 whitespace-nowrap ml-4">
                        {new Date(assignment.dueDate).toLocaleDateString()}
                      </span>
                    </div>))}
                </div>)}
            </div>)}

          {extracted.quizzes && extracted.quizzes.length > 0 && (<div className="bg-white rounded-lg border overflow-hidden">
              <button onClick={() => toggleSection('quizzes')} className="w-full flex items-center justify-between p-4 hover:bg-gray-50">
                <div className="flex items-center gap-3">
                  <FileText className="w-5 h-5 text-yellow-600"/>
                  <span className="font-medium text-gray-900">Quizzes ({extracted.quizzes.length})</span>
                </div>
                {expandedSections.has('quizzes') ? (<ChevronUp className="w-5 h-5 text-gray-400"/>) : (<ChevronDown className="w-5 h-5 text-gray-400"/>)}
              </button>
              {expandedSections.has('quizzes') && (<div className="border-t divide-y">
                  {extracted.quizzes.map((quiz, idx) => (<div key={idx} className="p-4 flex justify-between items-center">
                      <p className="font-medium text-gray-900">{quiz.title}</p>
                      <span className="text-sm text-gray-500">
                        {new Date(quiz.date).toLocaleDateString()}
                      </span>
                    </div>))}
                </div>)}
            </div>)}

          {extracted.exams && extracted.exams.length > 0 && (<div className="bg-white rounded-lg border overflow-hidden">
              <button onClick={() => toggleSection('exams')} className="w-full flex items-center justify-between p-4 hover:bg-gray-50">
                <div className="flex items-center gap-3">
                  <AlertCircle className="w-5 h-5 text-red-600"/>
                  <span className="font-medium text-gray-900">Exams ({extracted.exams.length})</span>
                </div>
                {expandedSections.has('exams') ? (<ChevronUp className="w-5 h-5 text-gray-400"/>) : (<ChevronDown className="w-5 h-5 text-gray-400"/>)}
              </button>
              {expandedSections.has('exams') && (<div className="border-t divide-y">
                  {extracted.exams.map((exam, idx) => (<div key={idx} className="p-4 flex justify-between items-start">
                      <div>
                        <p className="font-medium text-gray-900">{exam.title}</p>
                        {exam.time && <p className="text-sm text-gray-600 mt-1">{exam.time}</p>}
                      </div>
                      <span className="text-sm text-gray-500 whitespace-nowrap ml-4">
                        {new Date(exam.date).toLocaleDateString()}
                      </span>
                    </div>))}
                </div>)}
            </div>)}

          {extracted.tutorials && extracted.tutorials.length > 0 && (<div className="bg-white rounded-lg border overflow-hidden">
              <button onClick={() => toggleSection('tutorials')} className="w-full flex items-center justify-between p-4 hover:bg-gray-50">
                <div className="flex items-center gap-3">
                  <BookOpen className="w-5 h-5 text-purple-600"/>
                  <span className="font-medium text-gray-900">
                    Tutorials ({extracted.tutorials.length})
                  </span>
                </div>
                {expandedSections.has('tutorials') ? (<ChevronUp className="w-5 h-5 text-gray-400"/>) : (<ChevronDown className="w-5 h-5 text-gray-400"/>)}
              </button>
              {expandedSections.has('tutorials') && (<div className="border-t divide-y">
                  {extracted.tutorials.map((tutorial, idx) => (<div key={idx} className="p-4 flex justify-between items-center">
                      <p className="font-medium text-gray-900">{tutorial.title}</p>
                      <span className="text-sm text-gray-500">
                        {new Date(tutorial.date).toLocaleDateString()}
                      </span>
                    </div>))}
                </div>)}
            </div>)}

          {extracted.schedule && extracted.schedule.length > 0 && (<div className="bg-white rounded-lg border overflow-hidden">
              <button onClick={() => toggleSection('schedule')} className="w-full flex items-center justify-between p-4 hover:bg-gray-50">
                <div className="flex items-center gap-3">
                  <Calendar className="w-5 h-5 text-green-600"/>
                  <span className="font-medium text-gray-900">
                    Class Schedule ({extracted.schedule.length})
                  </span>
                </div>
                {expandedSections.has('schedule') ? (<ChevronUp className="w-5 h-5 text-gray-400"/>) : (<ChevronDown className="w-5 h-5 text-gray-400"/>)}
              </button>
              {expandedSections.has('schedule') && (<div className="border-t divide-y max-h-64 overflow-y-auto">
                  {extracted.schedule.map((session, idx) => (<div key={idx} className="p-4 flex justify-between items-start">
                      <div className="flex-1">
                        <p className="font-medium text-gray-900">{session.topic}</p>
                        {session.reading && (<p className="text-sm text-gray-600 mt-1">Reading: {session.reading}</p>)}
                      </div>
                      <span className="text-sm text-gray-500 whitespace-nowrap ml-4">

                        {session.date
                            ? new Date(session.date).toLocaleDateString()
                            : session.weekOf
                                ? `Week of ${new Date(session.weekOf).toLocaleDateString()}`
                                : 'No date'}
                      </span>
                    </div>))}
                </div>)}
            </div>)}
        </div>

        {error && (<div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            <AlertCircle className="w-4 h-4 flex-shrink-0"/>
            {error}
          </div>)}

        {courseMismatch && (<div role="alert" className="mb-4 rounded-lg border border-amber-300 bg-amber-50 p-4">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5"/>
              <div>
                <p className="font-medium text-amber-900">Wrong course?</p>
                <p className="mt-1 text-sm text-amber-800">{courseMismatch}</p>
                <p className="mt-2 text-sm text-amber-800">
                  Nothing has been created yet. Change the course above, or import anyway
                  if the code is wrong.
                </p>
              </div>
            </div>
          </div>)}

        <div className="flex gap-3">
          <Button variant="outline" onClick={() => setStep('upload')} className="flex-1">
            Cancel
          </Button>
          <Button onClick={() => handleConfirm(Boolean(courseMismatch))} className="flex-1 gap-2" size="lg">
            <CheckCircle className="w-5 h-5"/>
            {courseMismatch ? 'Import anyway' : 'Confirm & Create All'}
          </Button>
        </div>
      </div>);
    }
    if (step === 'creating') {
        return (<div className="text-center py-16">
        <Loader2 className="w-16 h-16 text-blue-600 animate-spin mx-auto mb-4"/>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">Creating records...</h3>
        <p className="text-gray-600">Adding assignments, events, and notifications to your calendar</p>
      </div>);
    }
    if (step === 'done' && results) {
        return (<div className="text-center py-8 space-y-6">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-green-100 mb-4">
          <CheckCircle className="w-12 h-12 text-green-600"/>
        </div>
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">All Done! </h2>
          <p className="text-gray-600 max-w-md mx-auto">
            Your syllabus has been analyzed and everything has been added to your calendar!
          </p>
        </div>

        <div className="bg-white rounded-xl border p-6 max-w-md mx-auto">
          <h3 className="font-semibold text-gray-900 mb-4">Created:</h3>
          <div className="space-y-2 text-left">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Assignments</span>
              <span className="font-medium text-gray-900">{results.assignments}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Quizzes</span>
              <span className="font-medium text-gray-900">{results.quizzes}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Exams</span>
              <span className="font-medium text-gray-900">{results.exams}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Tutorials</span>
              <span className="font-medium text-gray-900">{results.tutorials}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Class Events</span>
              <span className="font-medium text-gray-900">{results.classEvents}</span>
            </div>
            <div className="flex justify-between text-sm border-t pt-2 mt-2">
              <span className="text-gray-600">Notifications Scheduled</span>
              <span className="font-medium text-gray-900">{results.notifications}</span>
            </div>
          </div>
        </div>

        <div className="flex gap-3 justify-center">
          <Button variant="outline" onClick={reset}>
            Analyze Another
          </Button>
          <Button onClick={reset}>Done</Button>
        </div>
      </div>);
    }
    return null;
}
