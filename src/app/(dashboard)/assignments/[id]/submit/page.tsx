'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Upload, Loader2, CheckCircle2, AlertCircle, X, File, FileCode, Sparkles, } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';
import type { Assignment, Course } from '@/types/database';
interface AssignmentWithCourse extends Assignment {
    course: Pick<Course, 'id' | 'name' | 'color' | 'code'> | null;
}
interface UploadedFile {
    file: File;
    content: string;
    filePath?: string;
}
export default function SubmitAssignmentPage() {
    const { id } = useParams<{
        id: string;
    }>();
    const router = useRouter();
    const { user } = useAuth();
    const [assignment, setAssignment] = useState<AssignmentWithCourse | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isUploading, setIsUploading] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [content, setContent] = useState('');
    const [submissionType, setSubmissionType] = useState<'text' | 'code' | 'summary' | 'notes'>('code');
    const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
    const [submitted, setSubmitted] = useState(false);
    const [validationResult, setValidationResult] = useState<{
        score: number;
        feedback: string;
        suggestions: string[];
    } | null>(null);
    useEffect(() => {
        const fetchAssignment = async () => {
            if (!user || !id)
                return;
            try {
                const response = await fetch(`/api/assignments/${id}`);
                const data = await response.json();
                if (!response.ok) {
                    router.push('/assignments');
                    return;
                }
                setAssignment(data.assignment);
            }
            catch (error) {
                console.error('Error fetching assignment:', error);
                router.push('/assignments');
            }
            finally {
                setIsLoading(false);
            }
        };
        fetchAssignment();
    }, [user, id, router]);
    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || []);
        if (files.length === 0)
            return;
        setIsUploading(true);
        setError('');
        try {
            const newFiles: UploadedFile[] = [];
            for (const file of files) {
                const text = await file.text();
                newFiles.push({
                    file,
                    content: text,
                });
            }
            setUploadedFiles([...uploadedFiles, ...newFiles]);
        }
        catch (error) {
            setError('Failed to read files');
        }
        finally {
            setIsUploading(false);
        }
    };
    const removeFile = (index: number) => {
        setUploadedFiles(uploadedFiles.filter((_, i) => i !== index));
    };
    const handleMarkComplete = async () => {
        if (!content.trim() && uploadedFiles.length === 0) {
            setError('Please provide content or upload files');
            return;
        }
        setIsSubmitting(true);
        setError('');
        try {
            const filePaths: string[] = [];
            for (const uploadedFile of uploadedFiles) {
                const formData = new FormData();
                formData.append('file', uploadedFile.file);
                formData.append('assignmentId', id as string);
                const uploadResponse = await fetch('/api/submissions/upload', {
                    method: 'POST',
                    body: formData,
                });
                if (!uploadResponse.ok) {
                    throw new Error(`Failed to upload ${uploadedFile.file.name}`);
                }
                const uploadData = await uploadResponse.json();
                filePaths.push(uploadData.filePath);
            }
            const response = await fetch('/api/submissions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    assignmentId: id,
                    content: content || `Submitted ${uploadedFiles.length} file(s)`,
                    submissionType,
                    filePath: filePaths[0] || null,
                    fileName: uploadedFiles[0]?.file.name || null,
                }),
            });
            if (!response.ok) {
                throw new Error('Failed to create submission');
            }
            setSubmitted(true);
            setTimeout(() => {
                router.push(`/assignments/${id}`);
            }, 2000);
        }
        catch (error: any) {
            setError(error.message || 'Failed to submit work');
        }
        finally {
            setIsSubmitting(false);
        }
    };
    const handleCheckWork = async () => {
        if (!content.trim() && uploadedFiles.length === 0) {
            setError('Please provide content or upload files');
            return;
        }
        setIsSubmitting(true);
        setError('');
        setValidationResult(null);
        try {
            let fullContent = content;
            if (uploadedFiles.length > 0) {
                fullContent += '\n\n--- Submitted Files ---\n\n';
                for (const uploadedFile of uploadedFiles) {
                    fullContent += `\n// File: ${uploadedFile.file.name}\n`;
                    fullContent += uploadedFile.content;
                    fullContent += '\n\n';
                }
            }
            const filePaths: string[] = [];
            for (const uploadedFile of uploadedFiles) {
                const formData = new FormData();
                formData.append('file', uploadedFile.file);
                formData.append('assignmentId', id as string);
                const uploadResponse = await fetch('/api/submissions/upload', {
                    method: 'POST',
                    body: formData,
                });
                if (!uploadResponse.ok) {
                    throw new Error(`Failed to upload ${uploadedFile.file.name}`);
                }
                const uploadData = await uploadResponse.json();
                filePaths.push(uploadData.filePath);
            }
            const response = await fetch('/api/submissions/validate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    assignmentId: id,
                    content: fullContent,
                    submissionType,
                    filePath: filePaths[0] || null,
                    fileName: uploadedFiles[0]?.file.name || null,
                }),
            });
            const data = await response.json();
            if (!response.ok) {
                setError(data.error || 'Failed to validate work');
                return;
            }
            setValidationResult({
                score: data.submission.score,
                feedback: data.submission.feedback,
                suggestions: data.submission.suggestions || [],
            });
            setSubmitted(true);
        }
        catch (error: any) {
            setError(error.message || 'Failed to check work');
        }
        finally {
            setIsSubmitting(false);
        }
    };
    if (isLoading) {
        return (<div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600"/>
      </div>);
    }
    if (!assignment) {
        return null;
    }
    if (submitted && !validationResult) {
        return (<div className="max-w-3xl mx-auto py-20 text-center">
        <CheckCircle2 className="w-16 h-16 text-green-600 mx-auto mb-4"/>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
          Work Submitted!
        </h2>
        <p className="text-gray-600 dark:text-gray-400 mb-4">
          Your submission has been recorded.
        </p>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Redirecting...
        </p>
      </div>);
    }
    if (submitted && validationResult) {
        return (<div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-start gap-4">
          <Link href={`/assignments/${assignment.id}`} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors mt-1">
            <ArrowLeft className="w-5 h-5 text-gray-600 dark:text-gray-400"/>
          </Link>
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              AI Feedback
            </h1>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-6">
          <div className="flex items-start gap-3 mb-4">
            <Sparkles className="w-6 h-6 text-blue-600 dark:text-blue-400 mt-0.5"/>
            <div className="flex-1">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-1">
                Analysis Complete
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                DeepSeek has analyzed your submission against the assignment requirements.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Quality Score
              </p>
              <div className="flex items-center gap-3">
                <div className="flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                  <div className={cn('h-2 rounded-full transition-all', validationResult.score >= 0.7 ? 'bg-green-500' :
                validationResult.score >= 0.4 ? 'bg-yellow-500' : 'bg-red-500')} style={{ width: `${validationResult.score * 100}%` }}/>
                </div>
                <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                  {Math.round(validationResult.score * 100)}%
                </span>
              </div>
            </div>

            <div>
              <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Feedback
              </p>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                {validationResult.feedback}
              </p>
            </div>

            {validationResult.suggestions.length > 0 && (<div>
                <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Suggestions for Improvement
                </p>
                <ul className="space-y-1">
                  {validationResult.suggestions.map((suggestion, i) => (<li key={i} className="text-sm text-gray-600 dark:text-gray-400 flex items-start gap-2">
                      <span className="text-blue-600 dark:text-blue-400 mt-0.5">•</span>
                      <span>{suggestion}</span>
                    </li>))}
                </ul>
              </div>)}
          </div>
        </div>

        <div className="flex justify-center">
          <Link href={`/assignments/${id}`}>
            <Button>
              Back to Assignment
            </Button>
          </Link>
        </div>
      </div>);
    }
    return (<div className="max-w-3xl mx-auto space-y-6">

      <div className="flex items-start gap-4">
        <Link href={`/assignments/${assignment.id}`} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors mt-1">
          <ArrowLeft className="w-5 h-5 text-gray-600 dark:text-gray-400"/>
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Submit Work
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            {assignment.title}
          </p>
          {assignment.course && (<p className="text-sm text-gray-500 mt-1">
              {assignment.course.code
                ? `${assignment.course.code} - ${assignment.course.name}`
                : assignment.course.name}
            </p>)}
        </div>
      </div>

      {error && (<div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900 rounded-lg">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400"/>
            <p className="text-red-700 dark:text-red-400">{error}</p>
          </div>
        </div>)}

      <div className="space-y-6">

        <div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-6">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
            Upload Files (Optional)
          </label>

          {uploadedFiles.length === 0 ? (<div className="border-2 border-dashed dark:border-gray-600 border-gray-300 rounded-lg p-8 text-center">
              <FileCode className="w-10 h-10 text-gray-400 mx-auto mb-3"/>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                Upload code files (.java, .py, .cpp, etc.)
              </p>
              <label className="cursor-pointer">
                <span className="text-sm text-blue-600 dark:text-blue-400 hover:underline">
                  Choose files
                </span>
                <input type="file" onChange={handleFileChange} className="hidden" multiple accept=".txt,.md,.java,.py,.cpp,.c,.h,.hpp,.js,.ts,.jsx,.tsx,.html,.css,.json,.xml,.yaml,.yml,.sql,.sh,.bash,.r,.m"/>
              </label>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                Text and code files only, max 1MB each
              </p>
            </div>) : (<div className="space-y-3">
              {uploadedFiles.map((uploadedFile, index) => (<div key={index} className="border dark:border-gray-600 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <FileCode className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5"/>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                        {uploadedFile.file.name}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                        {(uploadedFile.file.size / 1024).toFixed(1)} KB • {uploadedFile.content.split('\n').length} lines
                      </p>
                      <div className="mt-3 p-3 bg-gray-50 dark:bg-gray-900 rounded border dark:border-gray-700 max-h-32 overflow-y-auto">
                        <pre className="text-xs text-gray-700 dark:text-gray-300 whitespace-pre-wrap font-mono">
                          {uploadedFile.content.substring(0, 300)}
                          {uploadedFile.content.length > 300 && '...'}
                        </pre>
                      </div>
                    </div>
                    <button type="button" onClick={() => removeFile(index)} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors">
                      <X className="w-4 h-4 text-gray-500 dark:text-gray-400"/>
                    </button>
                  </div>
                </div>))}
              <label className="cursor-pointer">
                <span className="text-sm text-blue-600 dark:text-blue-400 hover:underline">
                  + Add more files
                </span>
                <input type="file" onChange={handleFileChange} className="hidden" multiple accept=".txt,.md,.java,.py,.cpp,.c,.h,.hpp,.js,.ts,.jsx,.tsx,.html,.css,.json,.xml,.yaml,.yml,.sql,.sh,.bash,.r,.m"/>
              </label>
            </div>)}
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-6">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
            Additional Notes (Optional)
          </label>
          <textarea value={content} onChange={(e) => setContent(e.target.value)} rows={6} className="w-full px-4 py-3 border dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm" placeholder="Add any notes, explanations, or reflections about your work..."/>
        </div>

        <div className="bg-gray-50 dark:bg-gray-900 rounded-xl border dark:border-gray-700 p-6">
          <h3 className="text-sm font-medium text-gray-900 dark:text-white mb-3">
            Choose an action:
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Button type="button" onClick={handleMarkComplete} disabled={isSubmitting || (!content.trim() && uploadedFiles.length === 0)} variant="outline" className="gap-2 h-auto py-4 flex-col items-start text-left">
              <div className="flex items-center gap-2 w-full">
                <CheckCircle2 className="w-5 h-5"/>
                <span className="font-semibold">Mark as Complete</span>
              </div>
              <span className="text-xs text-gray-500 dark:text-gray-400 font-normal mt-1">
                Submit without AI feedback
              </span>
            </Button>
            <Button type="button" onClick={handleCheckWork} disabled={isSubmitting || (!content.trim() && uploadedFiles.length === 0)} className="gap-2 h-auto py-4 flex-col items-start text-left bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700">
              <div className="flex items-center gap-2 w-full">
                <Sparkles className="w-5 h-5"/>
                <span className="font-semibold">Check My Work</span>
              </div>
              <span className="text-xs text-blue-100 font-normal mt-1">
                Get AI analysis and feedback
              </span>
            </Button>
          </div>
          {isSubmitting && (<div className="flex items-center justify-center gap-2 mt-4 text-sm text-gray-600 dark:text-gray-400">
              <Loader2 className="w-4 h-4 animate-spin"/>
              <span>Processing...</span>
            </div>)}
        </div>

        <div className="flex justify-center">
          <Link href={`/assignments/${assignment.id}`}>
            <Button type="button" variant="ghost">
              Cancel
            </Button>
          </Link>
        </div>
      </div>
    </div>);
}
