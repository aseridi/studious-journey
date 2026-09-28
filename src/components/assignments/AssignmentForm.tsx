'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { assignmentSchema, assignmentStatuses, assignmentPriorities, statusColors, priorityColors, type AssignmentInput, type AssignmentStatus, type AssignmentPriority, } from '@/lib/validations/assignment';
import { cn } from '@/lib/utils';
import type { Assignment, Course } from '@/types/database';
interface AssignmentFormProps {
    assignment?: Assignment | null;
    courses: Course[];
    defaultCourseId?: string;
    onCancel?: () => void;
}
export function AssignmentForm({ assignment, courses, defaultCourseId, onCancel, }: AssignmentFormProps) {
    const router = useRouter();
    const isEditing = !!assignment;
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [courseId, setCourseId] = useState('');
    const [dueDate, setDueDate] = useState('');
    const [dueTime, setDueTime] = useState('');
    const [status, setStatus] = useState<AssignmentStatus>('pending');
    const [priority, setPriority] = useState<AssignmentPriority>('medium');
    const [estimatedMinutes, setEstimatedMinutes] = useState('');
    const [notes, setNotes] = useState('');
    useEffect(() => {
        if (assignment) {
            setTitle(assignment.title);
            setDescription(assignment.description || '');
            setCourseId(assignment.course_id);
            setStatus(assignment.status as AssignmentStatus);
            setPriority(assignment.priority as AssignmentPriority);
            setEstimatedMinutes(assignment.estimated_minutes?.toString() || '');
            setNotes(assignment.notes || '');
            if (assignment.due_date) {
                const date = new Date(assignment.due_date);
                const year = date.getFullYear();
                const month = String(date.getMonth() + 1).padStart(2, '0');
                const day = String(date.getDate()).padStart(2, '0');
                setDueDate(`${year}-${month}-${day}`);
                setDueTime(`${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`);
            }
        }
        else if (defaultCourseId) {
            setCourseId(defaultCourseId);
        }
    }, [assignment, defaultCourseId]);
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrors({});
        let dueDateISO: string | undefined = undefined;
        if (dueDate) {
            if (dueTime) {
                const localDateTime = new Date(`${dueDate}T${dueTime}:00`);
                dueDateISO = localDateTime.toISOString();
            }
            else {
                const localDateTime = new Date(`${dueDate}T23:59:00`);
                dueDateISO = localDateTime.toISOString();
            }
        }
        const formData: AssignmentInput = {
            title: title.trim(),
            description: description.trim() || undefined,
            courseId,
            dueDate: dueDateISO,
            status,
            priority,
            estimatedMinutes: estimatedMinutes ? parseInt(estimatedMinutes) : undefined,
            notes: notes.trim() || undefined,
        };
        const result = assignmentSchema.safeParse(formData);
        if (!result.success) {
            const fieldErrors: Record<string, string> = {};
            result.error.errors.forEach((err) => {
                const field = err.path[0] as string;
                fieldErrors[field] = err.message;
            });
            setErrors(fieldErrors);
            return;
        }
        setIsSubmitting(true);
        try {
            const url = isEditing
                ? `/api/assignments/${assignment.id}`
                : '/api/assignments';
            const method = isEditing ? 'PUT' : 'POST';
            const response = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData),
            });
            if (!response.ok) {
                const data = await response.json();
                throw new Error(data.error || 'Failed to save assignment');
            }
            const data = await response.json();
            router.push(`/assignments/${data.assignment.id}`);
            router.refresh();
        }
        catch (error: any) {
            setErrors({ submit: error.message });
        }
        finally {
            setIsSubmitting(false);
        }
    };
    const estimatedHours = estimatedMinutes
        ? Math.floor(parseInt(estimatedMinutes) / 60)
        : 0;
    const estimatedMins = estimatedMinutes
        ? parseInt(estimatedMinutes) % 60
        : 0;
    return (<form onSubmit={handleSubmit} className="space-y-6">

      <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Assignment title" error={errors.title} autoFocus/>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Course <span className="text-red-500">*</span>
        </label>
        <select value={courseId} onChange={(e) => setCourseId(e.target.value)} className={cn('w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500', errors.courseId && 'border-red-500')}>
          <option value="">Select a course</option>
          {courses.map((course) => (<option key={course.id} value={course.id}>
              {course.code ? `${course.code} - ` : ''}
              {course.name}
            </option>))}
        </select>
        {errors.courseId && (<p className="mt-1 text-sm text-red-600">{errors.courseId}</p>)}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Description
        </label>
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe the assignment requirements, submission format, grading criteria..." rows={8} maxLength={4000} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"/>
        <p className="mt-1 text-xs text-gray-500">
          {description.length} / 4000 characters
        </p>
        {errors.description && (<p className="mt-1 text-sm text-red-600">{errors.description}</p>)}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Input label="Due Date" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} error={errors.dueDate}/>
        <Input label="Due Time" type="time" value={dueTime} onChange={(e) => setDueTime(e.target.value)} hint="Default: 11:59 PM"/>
      </div>

      <div className="grid grid-cols-2 gap-4">

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Status
          </label>
          <div className="flex flex-wrap gap-2">
            {assignmentStatuses.map((s) => (<button key={s} type="button" onClick={() => setStatus(s)} className={cn('px-3 py-1.5 text-sm font-medium rounded-full transition-colors capitalize', status === s ? 'text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200')} style={{
                backgroundColor: status === s ? statusColors[s] : undefined,
            }}>
                {s.replace('_', ' ')}
              </button>))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Priority
          </label>
          <div className="flex flex-wrap gap-2">
            {assignmentPriorities.map((p) => (<button key={p} type="button" onClick={() => setPriority(p)} className={cn('px-3 py-1.5 text-sm font-medium rounded-full transition-colors capitalize', priority === p ? 'text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200')} style={{
                backgroundColor: priority === p ? priorityColors[p] : undefined,
            }}>
                {p}
              </button>))}
          </div>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Estimated Time (minutes)
        </label>
        <input type="number" min="0" max="10080" value={estimatedMinutes} onChange={(e) => setEstimatedMinutes(e.target.value)} placeholder="e.g., 60" className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"/>
        {estimatedMinutes && parseInt(estimatedMinutes) > 0 && (<p className="mt-1 text-sm text-gray-500">
            ≈ {estimatedHours > 0 ? `${estimatedHours}h ` : ''}
            {estimatedMins > 0 ? `${estimatedMins}m` : ''}
          </p>)}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Personal Notes
        </label>
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Add any personal notes or reminders..." rows={3} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"/>
      </div>

      {errors.submit && (<div className="p-3 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-sm text-red-700">{errors.submit}</p>
        </div>)}

      <div className="flex items-center justify-end gap-3 pt-4 border-t">
        <Button type="button" variant="outline" onClick={onCancel || (() => router.back())}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin"/>}
          {isEditing ? 'Save Changes' : 'Create Assignment'}
        </Button>
      </div>
    </form>);
}
