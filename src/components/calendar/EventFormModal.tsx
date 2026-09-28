'use client';
import { useState, useEffect } from 'react';
import { X, Loader2, MapPin, Bell, Repeat, Trash2 } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { ConfirmModal } from '@/components/ui/Modal';
import { eventTypes, eventColors, type EventType, type CalendarEventInput, } from '@/lib/validations/calendar';
import { formatDateKey, type CalendarEvent } from '@/lib/calendar-utils';
import { cn } from '@/lib/utils';
import type { Course } from '@/types/database';
interface EventFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (data: CalendarEventInput) => Promise<void>;
    onDelete?: () => Promise<void>;
    event?: CalendarEvent | null;
    initialDate?: Date;
    initialHour?: number;
    courses: Course[];
}
export function EventFormModal({ isOpen, onClose, onSave, onDelete, event, initialDate, initialHour, courses, }: EventFormModalProps) {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [showAdvanced, setShowAdvanced] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [eventType, setEventType] = useState<EventType>('other');
    const [startDate, setStartDate] = useState('');
    const [startTime, setStartTime] = useState('');
    const [endDate, setEndDate] = useState('');
    const [endTime, setEndTime] = useState('');
    const [isAllDay, setIsAllDay] = useState(false);
    const [courseId, setCourseId] = useState('');
    const [location, setLocation] = useState('');
    const [reminderEnabled, setReminderEnabled] = useState(false);
    const [reminderMinutes, setReminderMinutes] = useState(30);
    useEffect(() => {
        if (isOpen) {
            if (event) {
                setTitle(event.title);
                setDescription(event.description || '');
                setEventType(event.event_type as EventType);
                const startDateTime = new Date(event.start_time);
                setStartDate(formatDateKey(startDateTime));
                setStartTime(event.is_all_day
                    ? ''
                    : `${String(startDateTime.getHours()).padStart(2, '0')}:${String(startDateTime.getMinutes()).padStart(2, '0')}`);
                if (event.end_time) {
                    const endDateTime = new Date(event.end_time);
                    setEndDate(formatDateKey(endDateTime));
                    setEndTime(event.is_all_day
                        ? ''
                        : `${String(endDateTime.getHours()).padStart(2, '0')}:${String(endDateTime.getMinutes()).padStart(2, '0')}`);
                }
                else {
                    setEndDate('');
                    setEndTime('');
                }
                setIsAllDay(event.is_all_day);
                setCourseId(event.course_id || '');
                setLocation(event.location || '');
                setShowAdvanced(!!(event.location));
            }
            else {
                setTitle('');
                setDescription('');
                setEventType('other');
                const date = initialDate || new Date();
                setStartDate(formatDateKey(date));
                if (initialHour !== undefined) {
                    setStartTime(`${String(initialHour).padStart(2, '0')}:00`);
                    setEndTime(`${String((initialHour + 1) % 24).padStart(2, '0')}:00`);
                }
                else {
                    setStartTime('');
                    setEndTime('');
                }
                setEndDate('');
                setIsAllDay(false);
                setCourseId('');
                setLocation('');
                setReminderEnabled(false);
                setReminderMinutes(30);
                setShowAdvanced(false);
            }
            setErrors({});
        }
    }, [isOpen, event, initialDate, initialHour]);
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrors({});
        if (!title.trim()) {
            setErrors({ title: 'Title is required' });
            return;
        }
        if (!startDate) {
            setErrors({ startDate: 'Start date is required' });
            return;
        }
        setIsSubmitting(true);
        try {
            const data: CalendarEventInput = {
                title: title.trim(),
                description: description.trim() || undefined,
                eventType,
                startDate,
                startTime: isAllDay ? undefined : startTime,
                endDate: endDate || undefined,
                endTime: isAllDay ? undefined : endTime,
                isAllDay,
                courseId: courseId || undefined,
                location: location.trim() || undefined,
                reminder: reminderEnabled
                    ? { enabled: true, minutesBefore: reminderMinutes }
                    : undefined,
            };
            await onSave(data);
            onClose();
        }
        catch (error: any) {
            setErrors({ submit: error.message || 'Failed to save event' });
        }
        finally {
            setIsSubmitting(false);
        }
    };
    const handleDelete = async () => {
        if (!onDelete)
            return;
        setIsDeleting(true);
        try {
            await onDelete();
            setShowDeleteModal(false);
            onClose();
        }
        catch (error) {
            console.error('Error deleting event:', error);
        }
        finally {
            setIsDeleting(false);
        }
    };
    if (!isOpen)
        return null;
    return (<>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">

        <div className="absolute inset-0 bg-black/50" onClick={onClose}/>

        <div className="relative bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-hidden">

          <div className="flex items-center justify-between px-6 py-4 border-b">
            <h2 className="text-lg font-semibold text-gray-900">
              {event ? 'Edit Event' : 'New Event'}
            </h2>
            <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
              <X className="w-5 h-5 text-gray-500"/>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-6 overflow-y-auto max-h-[calc(90vh-140px)]">
            <div className="space-y-4">

              <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Event title" error={errors.title} autoFocus/>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Event Type
                </label>
                <div className="flex flex-wrap gap-2">
                  {eventTypes.map((type) => (<button key={type} type="button" onClick={() => setEventType(type)} className={cn('px-3 py-1.5 text-sm font-medium rounded-full transition-colors capitalize', eventType === type
                ? 'text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200')} style={{
                backgroundColor: eventType === type ? eventColors[type] : undefined,
            }}>
                      {type}
                    </button>))}
                </div>
              </div>

              <div className="space-y-3">

                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={isAllDay} onChange={(e) => setIsAllDay(e.target.checked)} className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"/>
                  <span className="text-sm text-gray-700">All day event</span>
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <Input label="Start Date" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} error={errors.startDate}/>
                  {!isAllDay && (<Input label="Start Time" type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)}/>)}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Input label="End Date" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} hint="Optional"/>
                  {!isAllDay && (<Input label="End Time" type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)}/>)}
                </div>
              </div>

              {courses.length > 0 && (<div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Course (Optional)
                  </label>
                  <select value={courseId} onChange={(e) => setCourseId(e.target.value)} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                    <option value="">No course</option>
                    {courses.map((course) => (<option key={course.id} value={course.id}>
                        {course.code ? `${course.code} - ` : ''}
                        {course.name}
                      </option>))}
                  </select>
                </div>)}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description (Optional)
                </label>
                <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Add details about this event..." rows={3} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"/>
              </div>

              <button type="button" onClick={() => setShowAdvanced(!showAdvanced)} className="text-sm text-blue-600 hover:text-blue-700 font-medium">
                {showAdvanced ? 'Hide' : 'Show'} advanced options
              </button>

              {showAdvanced && (<div className="space-y-4 pt-2 border-t">

                  <div className="flex items-start gap-3">
                    <MapPin className="w-5 h-5 text-gray-400 mt-2"/>
                    <Input label="Location" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Add location" className="flex-1"/>
                  </div>

                  <div className="flex items-start gap-3">
                    <Bell className="w-5 h-5 text-gray-400 mt-2"/>
                    <div className="flex-1">
                      <label className="flex items-center gap-2 cursor-pointer mb-2">
                        <input type="checkbox" checked={reminderEnabled} onChange={(e) => setReminderEnabled(e.target.checked)} className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"/>
                        <span className="text-sm text-gray-700">
                          Set reminder
                        </span>
                      </label>
                      {reminderEnabled && (<select value={reminderMinutes} onChange={(e) => setReminderMinutes(Number(e.target.value))} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                          <option value={5}>5 minutes before</option>
                          <option value={10}>10 minutes before</option>
                          <option value={15}>15 minutes before</option>
                          <option value={30}>30 minutes before</option>
                          <option value={60}>1 hour before</option>
                          <option value={120}>2 hours before</option>
                          <option value={1440}>1 day before</option>
                        </select>)}
                    </div>
                  </div>
                </div>)}

              {errors.submit && (<p className="text-sm text-red-600">{errors.submit}</p>)}
            </div>

            <div className="flex items-center justify-between mt-6 pt-4 border-t">
              <div>
                {event && onDelete && (<Button type="button" variant="ghost" onClick={() => setShowDeleteModal(true)} className="text-red-600 hover:text-red-700 hover:bg-red-50">
                    <Trash2 className="w-4 h-4 mr-2"/>
                    Delete
                  </Button>)}
              </div>
              <div className="flex items-center gap-3">
                <Button type="button" variant="outline" onClick={onClose}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting && (<Loader2 className="w-4 h-4 mr-2 animate-spin"/>)}
                  {event ? 'Save Changes' : 'Create Event'}
                </Button>
              </div>
            </div>
          </form>
        </div>
      </div>

      <ConfirmModal isOpen={showDeleteModal} onClose={() => setShowDeleteModal(false)} onConfirm={handleDelete} title="Delete Event" description={`Are you sure you want to delete "${event?.title}"? This action cannot be undone.`} confirmText="Delete" variant="danger" isLoading={isDeleting}/>
    </>);
}
