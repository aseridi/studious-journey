'use client';
import { useEffect, useState } from 'react';
import { AssignmentBrief } from '@/components/assignments/AssignmentBrief';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Edit, Trash2, Calendar, Clock, BookOpen, MoreVertical, CheckCircle2, AlertCircle, Loader2, Upload, FileText, User, ChevronDown, ChevronUp, Sparkles, } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/Button';
import { ConfirmModal } from '@/components/ui/Modal';
import { statusColors, priorityColors, type AssignmentStatus, type AssignmentPriority, } from '@/lib/validations/assignment';
import { cn } from '@/lib/utils';
import type { Assignment, Course, WorkSubmission } from '@/types/database';
import { daysUntilPhrase } from '@/lib/plural';
interface AssignmentWithRelations extends Assignment {
    course: Pick<Course, 'id' | 'name' | 'color' | 'code' | 'professor'> | null;
    brief: {
        id: string;
        title: string;
        raw_text: string | null;
        processing_error: string | null;
    } | null;
}
export default function AssignmentDetailPage() {
    const { id } = useParams<{
        id: string;
    }>();
    const router = useRouter();
    const { user } = useAuth();
    const [assignment, setAssignment] = useState<AssignmentWithRelations | null>(null);
    const [submissions, setSubmissions] = useState<WorkSubmission[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [showMenu, setShowMenu] = useState(false);
    const [expandedSubmissions, setExpandedSubmissions] = useState<Set<string>>(new Set());
    useEffect(() => {
        const fetchData = async () => {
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
                const supabase = createClient();
                const { data: submissionsData } = await supabase
                    .from('work_submissions')
                    .select('*')
                    .eq('assignment_id', id)
                    .order('submitted_at', { ascending: false });
                if (submissionsData) {
                    setSubmissions(submissionsData);
                }
            }
            catch (error) {
                console.error('Error fetching assignment:', error);
                router.push('/assignments');
            }
            finally {
                setIsLoading(false);
            }
        };
        fetchData();
    }, [user, id, router]);
    const handleDelete = async () => {
        if (!assignment)
            return;
        setIsDeleting(true);
        try {
            const response = await fetch(`/api/assignments/${assignment.id}`, {
                method: 'DELETE',
            });
            if (response.ok) {
                router.push('/assignments');
            }
        }
        catch (error) {
            console.error('Error deleting assignment:', error);
        }
        finally {
            setIsDeleting(false);
        }
    };
    const handleStatusChange = async (status: AssignmentStatus) => {
        if (!assignment)
            return;
        try {
            const response = await fetch(`/api/assignments/${assignment.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status }),
            });
            if (response.ok) {
                const data = await response.json();
                setAssignment(data.assignment);
            }
        }
        catch (error) {
            console.error('Error updating status:', error);
        }
    };
    const toggleSubmission = (id: string) => {
        const newExpanded = new Set(expandedSubmissions);
        if (newExpanded.has(id)) {
            newExpanded.delete(id);
        }
        else {
            newExpanded.add(id);
        }
        setExpandedSubmissions(newExpanded);
    };
    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('en-US', {
            weekday: 'long',
            month: 'long',
            day: 'numeric',
            year: 'numeric',
        });
    };
    const formatTime = (dateString: string) => {
        return new Date(dateString).toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
            hour12: true,
        });
    };
    const formatDateTime = (dateString: string) => {
        return new Date(dateString).toLocaleString('en-US', {
            month: 'short',
            day: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
            hour12: true,
        });
    };
    const getDueStatus = () => {
        if (!assignment?.due_date)
            return null;
        const due = new Date(assignment.due_date);
        const now = new Date();
        const diff = due.getTime() - now.getTime();
        const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
        if (assignment.status === 'completed') {
            return { text: 'Completed', color: 'text-green-600', icon: CheckCircle2 };
        }
        else if (days < 0) {
            return { text: `${Math.abs(days)} days overdue`, color: 'text-red-600', icon: AlertCircle };
        }
        else if (days === 0) {
            return { text: 'Due today', color: 'text-orange-600', icon: AlertCircle };
        }
        else if (days === 1) {
            return { text: 'Due tomorrow', color: 'text-yellow-600', icon: Calendar };
        }
        else {
            return { text: `Due ${daysUntilPhrase(days)}`, color: 'text-gray-600', icon: Calendar };
        }
    };
    if (isLoading) {
        return (<div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600"/>
      </div>);
    }
    if (!assignment) {
        return (<div className="text-center py-20">
        <h2 className="text-xl font-semibold text-gray-900">Assignment not found</h2>
        <Link href="/assignments" className="text-blue-600 hover:underline mt-2 block">
          Back to assignments
        </Link>
      </div>);
    }
    const status = assignment.status as AssignmentStatus;
    const priority = assignment.priority as AssignmentPriority;
    const dueStatus = getDueStatus();
    return (<div className="space-y-6">

      <div className="flex items-start justify-between">
        <div className="flex items-start gap-4">
          <Link href="/assignments" className="p-2 hover:bg-gray-100 rounded-lg transition-colors mt-1">
            <ArrowLeft className="w-5 h-5 text-gray-600"/>
          </Link>
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="px-2 py-0.5 text-xs font-medium rounded-full capitalize" style={{
            backgroundColor: `${statusColors[status]}20`,
            color: statusColors[status],
        }}>
                {status.replace('_', ' ')}
              </span>
              <span className="px-2 py-0.5 text-xs font-medium rounded-full capitalize" style={{
            backgroundColor: `${priorityColors[priority]}20`,
            color: priorityColors[priority],
        }}>
                {priority} priority
              </span>
            </div>
            <h1 className="text-2xl font-bold text-gray-900">{assignment.title}</h1>
            {assignment.course && (<Link href={`/courses/${assignment.course.id}`} className="inline-flex items-center gap-1 mt-2 text-sm hover:underline" style={{ color: assignment.course.color || '#6B7280' }}>
                <BookOpen className="w-4 h-4"/>
                {assignment.course.code
                ? `${assignment.course.code} - ${assignment.course.name}`
                : assignment.course.name}
              </Link>)}
          </div>
        </div>

        <div className="relative">
          <button onClick={() => setShowMenu(!showMenu)} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <MoreVertical className="w-5 h-5 text-gray-600"/>
          </button>

          {showMenu && (<>
              <div className="fixed inset-0 z-10" onClick={() => setShowMenu(false)}/>
              <div className="absolute right-0 mt-1 w-48 bg-white rounded-lg shadow-lg border py-1 z-20">
                {status !== 'completed' && (<button onClick={() => {
                    setShowMenu(false);
                    handleStatusChange('completed');
                }} className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 w-full text-left">
                    <CheckCircle2 className="w-4 h-4"/>
                    Mark Complete
                  </button>)}
                <Link href={`/assignments/${assignment.id}/edit`} className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50" onClick={() => setShowMenu(false)}>
                  <Edit className="w-4 h-4"/>
                  Edit Assignment
                </Link>
                <button onClick={() => {
                setShowMenu(false);
                setShowDeleteModal(true);
            }} className="flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50 w-full text-left">
                  <Trash2 className="w-4 h-4"/>
                  Delete Assignment
                </button>
              </div>
            </>)}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

        {assignment.due_date && dueStatus && (<div className="bg-white rounded-xl border p-4">
            <div className="flex items-center gap-3">
              <div className={cn('p-2 rounded-lg', dueStatus.color.replace('text-', 'bg-').replace('600', '50'))}>
                <dueStatus.icon className={cn('w-5 h-5', dueStatus.color)}/>
              </div>
              <div>
                <p className="text-xs text-gray-500">Due Date</p>
                <p className="font-medium text-gray-900">
                  {formatDate(assignment.due_date)}
                </p>
                <p className="text-sm text-gray-500">
                  at {formatTime(assignment.due_date)}
                </p>
              </div>
            </div>
          </div>)}

        {assignment.estimated_minutes && (<div className="bg-white rounded-xl border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-50 rounded-lg">
                <Clock className="w-5 h-5 text-blue-600"/>
              </div>
              <div>
                <p className="text-xs text-gray-500">Estimated Time</p>
                <p className="font-medium text-gray-900">
                  {assignment.estimated_minutes < 60
                ? `${assignment.estimated_minutes} minutes`
                : `${Math.round(assignment.estimated_minutes / 60)} hours`}
                </p>
              </div>
            </div>
          </div>)}

        {assignment.course?.professor && (<div className="bg-white rounded-xl border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-50 rounded-lg">
                <User className="w-5 h-5 text-purple-600"/>
              </div>
              <div>
                <p className="text-xs text-gray-500">Professor</p>
                <p className="font-medium text-gray-900">
                  {assignment.course.professor}
                </p>
              </div>
            </div>
          </div>)}
      </div>

      {assignment.description && (<div className="bg-white rounded-xl border p-6">
          <h2 className="font-semibold text-gray-900 mb-3">Description</h2>
          <p className="text-gray-600 whitespace-pre-wrap">{assignment.description}</p>
        </div>)}

      {assignment.notes && (<div className="bg-white rounded-xl border p-6">
          <h2 className="font-semibold text-gray-900 mb-3">Personal Notes</h2>
          <p className="text-gray-600 whitespace-pre-wrap">{assignment.notes}</p>
        </div>)}

      <AssignmentBrief assignmentId={String(id)} brief={assignment.brief
            ? {
                id: assignment.brief.id,
                title: assignment.brief.title,
                hasText: Boolean(assignment.brief.raw_text),
                characters: assignment.brief.raw_text?.length,
                parseError: assignment.brief.processing_error,
            }
            : null} onChange={(next) => setAssignment((prev) => prev
            ? {
                ...prev,
                brief: next
                    ? { id: next.id, title: next.title, raw_text: next.hasText ? 'x' : null, processing_error: next.parseError ?? null }
                    : null,
            }
            : prev)}/>

      <div className="bg-white rounded-xl border">
        <div className="flex items-center justify-between p-4 border-b">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-gray-600"/>
            <h2 className="font-semibold text-gray-900">Submissions</h2>
            <span className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded-full">
              {submissions.length}
            </span>
          </div>
          <Link href={`/assignments/${assignment.id}/submit`}>
            <Button size="sm" className="gap-2">
              <Upload className="w-4 h-4"/>
              Submit Work
            </Button>
          </Link>
        </div>

        {submissions.length > 0 ? (<div className="divide-y dark:divide-gray-700">
            {submissions.map((submission) => {
                const isExpanded = expandedSubmissions.has(submission.id);
                const score = submission.validation_score;
                const hasAIFeedback = score !== null && score >= 0;
                return (<div key={submission.id} className="p-4">
                  <div className="space-y-3">

                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2">
                          <span className={cn('px-2 py-0.5 text-xs font-medium rounded-full', submission.is_valid
                        ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                        : 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400')}>
                            {submission.is_valid ? 'Validated' : 'Pending Review'}
                          </span>
                          <span className="text-xs text-gray-500 dark:text-gray-400">
                            {submission.submission_type}
                          </span>
                          {hasAIFeedback && (<span className="flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400">
                              <Sparkles className="w-3 h-3"/>
                              AI Reviewed
                            </span>)}
                        </div>

                        {!isExpanded && (<p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2">
                            {(submission.content ?? '').substring(0, 200)}
                            {(submission.content ?? '').length > 200 && '...'}
                          </p>)}
                      </div>
                      <p className="text-xs text-gray-400 dark:text-gray-500 whitespace-nowrap">
                        {formatDateTime(submission.submitted_at ?? '')}
                      </p>
                    </div>

                    {hasAIFeedback && !isExpanded && (<div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-900 rounded-lg p-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400"/>
                            <span className="text-sm font-medium text-blue-900 dark:text-blue-400">
                              Score: {Math.round(score! * 100)}%
                            </span>
                          </div>
                          <button onClick={() => toggleSubmission(submission.id)} className="text-xs text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1">
                            View Feedback
                            <ChevronDown className="w-3 h-3"/>
                          </button>
                        </div>
                      </div>)}

                    {isExpanded && (<div className="space-y-3 pt-2 border-t dark:border-gray-700">

                        <div>
                          <p className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
                            Submitted Work
                          </p>
                          <div className="bg-gray-50 dark:bg-gray-900 border dark:border-gray-700 rounded-lg p-3 max-h-60 overflow-y-auto">
                            <pre className="text-xs text-gray-700 dark:text-gray-300 whitespace-pre-wrap font-mono">
                              {submission.content}
                            </pre>
                          </div>
                        </div>

                        {hasAIFeedback && (<div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-900 rounded-lg p-4">
                            <div className="flex items-start gap-3 mb-3">
                              <Sparkles className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5"/>
                              <div className="flex-1">
                                <h4 className="font-semibold text-blue-900 dark:text-blue-400 mb-1">
                                  AI Analysis
                                </h4>
                                <p className="text-xs text-blue-700 dark:text-blue-500">
                                  DeepSeek analyzed your submission
                                </p>
                              </div>
                            </div>

                            <div className="space-y-3">

                              <div>
                                <p className="text-xs font-medium text-blue-900 dark:text-blue-400 mb-1">
                                  Quality Score
                                </p>
                                <div className="flex items-center gap-3">
                                  <div className="flex-1 bg-blue-200 dark:bg-blue-900 rounded-full h-2">
                                    <div className={cn('h-2 rounded-full transition-all', score! >= 0.7 ? 'bg-green-500' :
                                score! >= 0.4 ? 'bg-yellow-500' : 'bg-red-500')} style={{ width: `${score! * 100}%` }}/>
                                  </div>
                                  <span className="text-sm font-semibold text-blue-900 dark:text-blue-400">
                                    {Math.round(score! * 100)}%
                                  </span>
                                </div>
                              </div>

                              {submission.validation_feedback && (<div>
                                  <p className="text-xs font-medium text-blue-900 dark:text-blue-400 mb-1">
                                    Feedback
                                  </p>
                                  <p className="text-sm text-blue-800 dark:text-blue-300">
                                    {submission.validation_feedback}
                                  </p>
                                </div>)}
                            </div>
                          </div>)}

                        <button onClick={() => toggleSubmission(submission.id)} className="text-xs text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 flex items-center gap-1">
                          <ChevronUp className="w-3 h-3"/>
                          Show Less
                        </button>
                      </div>)}
                  </div>
                </div>);
            })}
          </div>) : (<div className="p-8 text-center">
            <Upload className="w-10 h-10 text-gray-300 mx-auto mb-3"/>
            <p className="text-gray-500">No submissions yet</p>
            <Link href={`/assignments/${assignment.id}/submit`} className="text-sm text-blue-600 hover:underline mt-1 inline-block">
              Submit your first work
            </Link>
          </div>)}
      </div>

      {status !== 'completed' && (<div className="flex items-center gap-3">
          <Button onClick={() => handleStatusChange('completed')} className="gap-2">
            <CheckCircle2 className="w-4 h-4"/>
            Mark as Complete
          </Button>
          <Link href={`/assignments/${assignment.id}/submit`}>
            <Button variant="outline" className="gap-2">
              <Upload className="w-4 h-4"/>
              Submit Work
            </Button>
          </Link>
        </div>)}

      <ConfirmModal isOpen={showDeleteModal} onClose={() => setShowDeleteModal(false)} onConfirm={handleDelete} title="Delete Assignment" description={`Are you sure you want to delete "${assignment.title}"? This will also delete all submissions for this assignment. This action cannot be undone.`} confirmText="Delete" variant="danger" isLoading={isDeleting}/>
    </div>);
}
