'use client';
import Link from 'next/link';
import { X, Edit, Trash2, MapPin, Clock, BookOpen, Calendar } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { formatTime, formatDisplayDate, getEventColor, type CalendarEvent } from '@/lib/calendar-utils';
import { cn } from '@/lib/utils';
interface EventDetailModalProps {
    isOpen: boolean;
    onClose: () => void;
    onEdit: () => void;
    onDelete: () => void;
    event: CalendarEvent | null;
}
export function EventDetailModal({ isOpen, onClose, onEdit, onDelete, event, }: EventDetailModalProps) {
    if (!isOpen || !event)
        return null;
    const eventColor = getEventColor(event);
    const startDate = new Date(event.start_time);
    const endDate = event.end_time ? new Date(event.end_time) : null;
    const getStatusBadge = (status?: string) => {
        if (!status)
            return null;
        const styles: Record<string, string> = {
            pending: 'bg-gray-100 text-gray-700',
            in_progress: 'bg-blue-100 text-blue-700',
            completed: 'bg-green-100 text-green-700',
            overdue: 'bg-red-100 text-red-700',
        };
        return (<span className={cn('px-2 py-1 text-xs font-medium rounded-full capitalize', styles[status] || styles.pending)}>
        {status.replace('_', ' ')}
      </span>);
    };
    const getPriorityBadge = (priority?: string) => {
        if (!priority)
            return null;
        const styles: Record<string, string> = {
            low: 'bg-gray-100 text-gray-700',
            medium: 'bg-yellow-100 text-yellow-700',
            high: 'bg-orange-100 text-orange-700',
            urgent: 'bg-red-100 text-red-700',
        };
        return (<span className={cn('px-2 py-1 text-xs font-medium rounded-full capitalize', styles[priority] || styles.low)}>
        {priority}
      </span>);
    };
    return (<div className="fixed inset-0 z-50 flex items-center justify-center p-4">

      <div className="absolute inset-0 bg-black/50" onClick={onClose}/>

      <div className="relative bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">

        <div className="h-2" style={{ backgroundColor: eventColor }}/>

        <div className="flex items-start justify-between p-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 text-xs font-medium rounded capitalize" style={{
            backgroundColor: `${eventColor}20`,
            color: eventColor,
        }}>
                {event.is_assignment ? 'Assignment' : event.event_type}
              </span>
              {event.is_assignment && getStatusBadge(event.status)}
              {event.is_assignment && getPriorityBadge(event.priority)}
            </div>
            <h2 className="text-xl font-semibold text-gray-900">{event.title}</h2>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <X className="w-5 h-5 text-gray-500"/>
          </button>
        </div>

        <div className="px-4 pb-4 space-y-4">

          <div className="flex items-start gap-3">
            <Clock className="w-5 h-5 text-gray-400 mt-0.5"/>
            <div>
              <p className="font-medium text-gray-900">
                {formatDisplayDate(startDate, 'full')}
              </p>
              {!event.is_all_day && (<p className="text-sm text-gray-600">
                  {formatTime(event.start_time)}
                  {endDate && ` - ${formatTime(event.end_time!)}`}
                </p>)}
              {event.is_all_day && (<p className="text-sm text-gray-600">All day</p>)}
            </div>
          </div>

          {event.course && (<div className="flex items-start gap-3">
              <BookOpen className="w-5 h-5 text-gray-400 mt-0.5"/>
              <div>
                <Link href={`/courses/${event.course.id}`} className="font-medium text-gray-900 hover:text-blue-600 transition-colors">
                  {event.course.name}
                </Link>
                {event.course.code && (<p className="text-sm text-gray-600">{event.course.code}</p>)}
              </div>
            </div>)}

          {event.location && (<div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-gray-400 mt-0.5"/>
              <p className="text-gray-900">{event.location}</p>
            </div>)}

          {event.description && (<div className="pt-3 border-t">
              <p className="text-sm text-gray-600 whitespace-pre-wrap">
                {event.description}
              </p>
            </div>)}

          {event.is_assignment && (<div className="pt-3 border-t">
              <Link href={`/assignments/${event.id}`} className="inline-flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700 font-medium">
                <Calendar className="w-4 h-4"/>
                View Assignment Details
              </Link>
            </div>)}
        </div>

        {!event.is_assignment && (<div className="flex items-center justify-end gap-3 px-4 py-3 bg-gray-50 border-t">
            <Button variant="ghost" onClick={onDelete} className="text-red-600 hover:text-red-700 hover:bg-red-50">
              <Trash2 className="w-4 h-4 mr-2"/>
              Delete
            </Button>
            <Button onClick={onEdit}>
              <Edit className="w-4 h-4 mr-2"/>
              Edit
            </Button>
          </div>)}
      </div>
    </div>);
}
