'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Calendar, Clock, MoreVertical, CheckCircle2, Edit, Trash2, BookOpen, AlertCircle, } from 'lucide-react';
import { statusColors, priorityColors, type AssignmentStatus, type AssignmentPriority, } from '@/lib/validations/assignment';
import { cn } from '@/lib/utils';
import type { Assignment, Course } from '@/types/database';
import { daysUntilPhrase } from '@/lib/plural';
interface AssignmentWithCourse extends Assignment {
    course: Pick<Course, 'id' | 'name' | 'color' | 'code'> | null;
}
interface AssignmentCardProps {
    assignment: AssignmentWithCourse;
    onStatusChange?: (id: string, status: AssignmentStatus) => void;
    onDelete?: (id: string) => void;
    selectable?: boolean;
    selected?: boolean;
    onSelect?: (id: string, selected: boolean) => void;
}
export function AssignmentCard({ assignment, onStatusChange, onDelete, selectable = false, selected = false, onSelect, }: AssignmentCardProps) {
    const [showMenu, setShowMenu] = useState(false);
    const status = assignment.status as AssignmentStatus;
    const priority = assignment.priority as AssignmentPriority;
    const formatDueDate = (dateString: string) => {
        const date = new Date(dateString);
        const now = new Date();
        const diff = date.getTime() - now.getTime();
        const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
        if (days < 0) {
            return { text: `${Math.abs(days)} days overdue`, urgent: true };
        }
        else if (days === 0) {
            return { text: 'Due today', urgent: true };
        }
        else if (days === 1) {
            return { text: 'Due tomorrow', urgent: false };
        }
        else if (days <= 7) {
            return { text: `Due ${daysUntilPhrase(days)}`, urgent: false };
        }
        else {
            return {
                text: date.toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                }),
                urgent: false,
            };
        }
    };
    const formatTime = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
            hour12: true,
        });
    };
    const dueInfo = assignment.due_date ? formatDueDate(assignment.due_date) : null;
    const handleMarkComplete = () => {
        setShowMenu(false);
        onStatusChange?.(assignment.id, 'completed');
    };
    const handleDelete = () => {
        setShowMenu(false);
        onDelete?.(assignment.id);
    };
    return (<div className={cn('bg-white rounded-xl border p-4 transition-all hover:shadow-md', selected && 'ring-2 ring-blue-500', status === 'completed' && 'opacity-75')}>
      <div className="flex items-start gap-3">

        {selectable && (<input type="checkbox" checked={selected} onChange={(e) => onSelect?.(assignment.id, e.target.checked)} className="mt-1 w-4 h-4 text-blue-600 rounded focus:ring-blue-500"/>)}

        <button onClick={handleMarkComplete} disabled={status === 'completed'} className={cn('mt-0.5 flex-shrink-0 w-5 h-5 rounded-full border-2 transition-colors', status === 'completed'
            ? 'bg-green-500 border-green-500'
            : 'border-gray-300 hover:border-green-500')}>
          {status === 'completed' && (<CheckCircle2 className="w-full h-full text-white"/>)}
        </button>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">
              <Link href={`/assignments/${assignment.id}`} className={cn('font-medium text-gray-900 hover:text-blue-600 transition-colors block truncate', status === 'completed' && 'line-through text-gray-500')}>
                {assignment.title}
              </Link>

              {assignment.course && (<Link href={`/courses/${assignment.course.id}`} className="inline-flex items-center gap-1 mt-1 text-xs hover:underline" style={{ color: assignment.course.color || '#6B7280' }}>
                  <BookOpen className="w-3 h-3"/>
                  {assignment.course.code || assignment.course.name}
                </Link>)}
            </div>

            <span className="px-2 py-0.5 text-xs font-medium rounded-full capitalize flex-shrink-0" style={{
            backgroundColor: `${priorityColors[priority]}20`,
            color: priorityColors[priority],
        }}>
              {priority}
            </span>
          </div>

          {assignment.description && (<p className="mt-1 text-sm text-gray-500 line-clamp-2">
              {assignment.description}
            </p>)}

          <div className="flex items-center gap-4 mt-3">
            {dueInfo && (<div className={cn('flex items-center gap-1 text-sm', dueInfo.urgent && status !== 'completed'
                ? 'text-red-600'
                : 'text-gray-500')}>
                {dueInfo.urgent && status !== 'completed' ? (<AlertCircle className="w-4 h-4"/>) : (<Calendar className="w-4 h-4"/>)}
                {dueInfo.text}
                {assignment.due_date && (<span className="text-gray-400 ml-1">
                    at {formatTime(assignment.due_date)}
                  </span>)}
              </div>)}

            {assignment.estimated_minutes && (<div className="flex items-center gap-1 text-sm text-gray-500">
                <Clock className="w-4 h-4"/>
                {assignment.estimated_minutes < 60
                ? `${assignment.estimated_minutes}m`
                : `${Math.round(assignment.estimated_minutes / 60)}h`}
              </div>)}

            <span className="px-2 py-0.5 text-xs font-medium rounded-full capitalize ml-auto" style={{
            backgroundColor: `${statusColors[status]}20`,
            color: statusColors[status],
        }}>
              {status.replace('_', ' ')}
            </span>
          </div>
        </div>

        <div className="relative">
          <button onClick={() => setShowMenu(!showMenu)} className="p-1 hover:bg-gray-100 rounded-lg transition-colors">
            <MoreVertical className="w-4 h-4 text-gray-400"/>
          </button>

          {showMenu && (<>
              <div className="fixed inset-0 z-10" onClick={() => setShowMenu(false)}/>
              <div className="absolute right-0 mt-1 w-40 bg-white rounded-lg shadow-lg border py-1 z-20">
                {status !== 'completed' && (<button onClick={handleMarkComplete} className="flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 w-full text-left">
                    <CheckCircle2 className="w-4 h-4"/>
                    Mark Complete
                  </button>)}
                <Link href={`/assignments/${assignment.id}/edit`} className="flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50" onClick={() => setShowMenu(false)}>
                  <Edit className="w-4 h-4"/>
                  Edit
                </Link>
                <button onClick={handleDelete} className="flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 w-full text-left">
                  <Trash2 className="w-4 h-4"/>
                  Delete
                </button>
              </div>
            </>)}
        </div>
      </div>
    </div>);
}
