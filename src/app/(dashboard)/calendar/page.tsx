'use client';
import { useState, useEffect, useCallback } from 'react';
import { Loader2, Filter, X } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { createClient } from '@/lib/supabase/client';
import { CalendarHeader, MonthView, WeekView, DayView, EventFormModal, EventDetailModal, } from '@/components/calendar';
import { navigateDate, getDateRange, type ViewMode, type CalendarEvent, } from '@/lib/calendar-utils';
import { ConfirmModal } from '@/components/ui/Modal';
import type { CalendarEventInput } from '@/lib/validations/calendar';
import type { Course } from '@/types/database';
import { cn } from '@/lib/utils';
export default function CalendarPage() {
    const { user } = useAuth();
    const [currentDate, setCurrentDate] = useState(new Date());
    const [selectedDate, setSelectedDate] = useState<Date | undefined>();
    const [viewMode, setViewMode] = useState<ViewMode>('month');
    const [events, setEvents] = useState<CalendarEvent[]>([]);
    const [courses, setCourses] = useState<Course[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [showFilters, setShowFilters] = useState(false);
    const [filterCourseId, setFilterCourseId] = useState<string>('');
    const [filterEventType, setFilterEventType] = useState<string>('');
    const [showAssignments, setShowAssignments] = useState(true);
    const [showEventForm, setShowEventForm] = useState(false);
    const [showEventDetail, setShowEventDetail] = useState(false);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
    const [initialDate, setInitialDate] = useState<Date | undefined>();
    const [initialHour, setInitialHour] = useState<number | undefined>();
    const [isDeleting, setIsDeleting] = useState(false);
    useEffect(() => {
        const fetchCourses = async () => {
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
            }
        };
        fetchCourses();
    }, [user]);
    const fetchEvents = useCallback(async () => {
        if (!user)
            return;
        setIsLoading(true);
        try {
            const { start, end } = getDateRange(currentDate, viewMode);
            const params = new URLSearchParams({
                start,
                end,
                includeAssignments: showAssignments.toString(),
            });
            if (filterCourseId) {
                params.append('courseId', filterCourseId);
            }
            if (filterEventType) {
                params.append('type', filterEventType);
            }
            const response = await fetch(`/api/calendar?${params}`);
            const data = await response.json();
            if (response.ok) {
                setEvents(data.events || []);
            }
        }
        catch (error) {
            console.error('Error fetching events:', error);
        }
        finally {
            setIsLoading(false);
        }
    }, [user, currentDate, viewMode, filterCourseId, filterEventType, showAssignments]);
    useEffect(() => {
        fetchEvents();
    }, [fetchEvents]);
    const handleNavigate = (direction: 'prev' | 'next') => {
        setCurrentDate(navigateDate(currentDate, direction, viewMode));
    };
    const handleToday = () => {
        setCurrentDate(new Date());
        setSelectedDate(new Date());
    };
    const handleViewModeChange = (mode: ViewMode) => {
        setViewMode(mode);
    };
    const handleDateSelect = (date: Date) => {
        setSelectedDate(date);
        if (viewMode === 'month') {
            setViewMode('day');
            setCurrentDate(date);
        }
    };
    const handleAddEvent = () => {
        setSelectedEvent(null);
        setInitialDate(selectedDate || currentDate);
        setInitialHour(undefined);
        setShowEventForm(true);
    };
    const handleTimeSlotClick = (date: Date, hour: number) => {
        setSelectedEvent(null);
        setInitialDate(date);
        setInitialHour(hour);
        setShowEventForm(true);
    };
    const handleEventClick = (event: CalendarEvent) => {
        setSelectedEvent(event);
        setShowEventDetail(true);
    };
    const handleEditEvent = () => {
        setShowEventDetail(false);
        setShowEventForm(true);
    };
    const handleDeleteEvent = () => {
        setShowEventDetail(false);
        setShowDeleteModal(true);
    };
    const handleSaveEvent = async (data: CalendarEventInput) => {
        const url = selectedEvent
            ? `/api/calendar/${selectedEvent.id}`
            : '/api/calendar';
        const method = selectedEvent ? 'PUT' : 'POST';
        const response = await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
        });
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to save event');
        }
        await fetchEvents();
    };
    const handleConfirmDelete = async () => {
        if (!selectedEvent || selectedEvent.is_assignment)
            return;
        setIsDeleting(true);
        try {
            const response = await fetch(`/api/calendar/${selectedEvent.id}`, {
                method: 'DELETE',
            });
            if (response.ok) {
                await fetchEvents();
                setShowDeleteModal(false);
                setSelectedEvent(null);
            }
        }
        catch (error) {
            console.error('Error deleting event:', error);
        }
        finally {
            setIsDeleting(false);
        }
    };
    const handleEventDrop = async (event: CalendarEvent, newDate: Date) => {
        if (event.is_assignment)
            return;
        try {
            const oldStart = new Date(event.start_time);
            const newStart = new Date(newDate);
            newStart.setHours(oldStart.getHours(), oldStart.getMinutes(), 0, 0);
            let newEnd: Date | undefined;
            if (event.end_time) {
                const oldEnd = new Date(event.end_time);
                const duration = oldEnd.getTime() - oldStart.getTime();
                newEnd = new Date(newStart.getTime() + duration);
            }
            const response = await fetch(`/api/calendar/${event.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    start_time: newStart.toISOString(),
                    end_time: newEnd?.toISOString(),
                }),
            });
            if (response.ok) {
                await fetchEvents();
            }
        }
        catch (error) {
            console.error('Error moving event:', error);
        }
    };
    const activeFiltersCount = [filterCourseId, filterEventType, !showAssignments].filter(Boolean).length;
    return (<div className="space-y-4">

      <CalendarHeader currentDate={currentDate} viewMode={viewMode} onNavigate={handleNavigate} onToday={handleToday} onViewModeChange={handleViewModeChange} onAddEvent={handleAddEvent}/>

      <div className="flex items-center gap-3">
        <button onClick={() => setShowFilters(!showFilters)} className={cn('flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-lg transition-colors', showFilters || activeFiltersCount > 0
            ? 'bg-blue-50 text-blue-700'
            : 'bg-gray-100 text-gray-700 hover:bg-gray-200')}>
          <Filter className="w-4 h-4"/>
          Filters
          {activeFiltersCount > 0 && (<span className="px-1.5 py-0.5 text-xs bg-blue-600 text-white rounded-full">
              {activeFiltersCount}
            </span>)}
        </button>

        {activeFiltersCount > 0 && (<button onClick={() => {
                setFilterCourseId('');
                setFilterEventType('');
                setShowAssignments(true);
            }} className="text-sm text-gray-500 hover:text-gray-700">
            Clear all
          </button>)}
      </div>

      {showFilters && (<div className="bg-white rounded-xl border p-4">
          <div className="flex flex-wrap items-center gap-4">

            <div className="flex items-center gap-2">
              <label className="text-sm text-gray-600">Course:</label>
              <select value={filterCourseId} onChange={(e) => setFilterCourseId(e.target.value)} className="px-3 py-1.5 text-sm border rounded-lg focus:ring-2 focus:ring-blue-500">
                <option value="">All courses</option>
                {courses.map((course) => (<option key={course.id} value={course.id}>
                    {course.code ? `${course.code} - ` : ''}
                    {course.name}
                  </option>))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <label className="text-sm text-gray-600">Type:</label>
              <select value={filterEventType} onChange={(e) => setFilterEventType(e.target.value)} className="px-3 py-1.5 text-sm border rounded-lg focus:ring-2 focus:ring-blue-500">
                <option value="">All types</option>
                <option value="class">Class</option>
                <option value="study">Study</option>
                <option value="exam">Exam</option>
                <option value="meeting">Meeting</option>
                <option value="reminder">Reminder</option>
                <option value="other">Other</option>
              </select>
            </div>

            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={showAssignments} onChange={(e) => setShowAssignments(e.target.checked)} className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"/>
              <span className="text-sm text-gray-700">Show assignments</span>
            </label>
          </div>
        </div>)}

      {isLoading ? (<div className="flex items-center justify-center py-20 bg-white rounded-xl border">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600"/>
        </div>) : (<>
          {viewMode === 'month' && (<MonthView currentDate={currentDate} selectedDate={selectedDate} events={events} onDateSelect={handleDateSelect} onEventClick={handleEventClick} onEventDrop={handleEventDrop}/>)}
          {viewMode === 'week' && (<WeekView currentDate={currentDate} selectedDate={selectedDate} events={events} onDateSelect={handleDateSelect} onEventClick={handleEventClick} onTimeSlotClick={handleTimeSlotClick}/>)}
          {viewMode === 'day' && (<DayView currentDate={currentDate} events={events} onEventClick={handleEventClick} onTimeSlotClick={handleTimeSlotClick}/>)}
        </>)}

      <div className="flex flex-wrap items-center gap-4 text-sm">
        <span className="text-gray-500">Event types:</span>
        {[
            { type: 'class', color: '#3B82F6', label: 'Class' },
            { type: 'study', color: '#10B981', label: 'Study' },
            { type: 'assignment', color: '#F59E0B', label: 'Assignment' },
            { type: 'exam', color: '#EF4444', label: 'Exam' },
            { type: 'meeting', color: '#8B5CF6', label: 'Meeting' },
        ].map(({ type, color, label }) => (<div key={type} className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: color }}/>
            <span className="text-gray-600">{label}</span>
          </div>))}
      </div>

      <EventFormModal isOpen={showEventForm} onClose={() => {
            setShowEventForm(false);
            setSelectedEvent(null);
        }} onSave={handleSaveEvent} onDelete={selectedEvent && !selectedEvent.is_assignment ? handleConfirmDelete : undefined} event={selectedEvent} initialDate={initialDate} initialHour={initialHour} courses={courses}/>

      <EventDetailModal isOpen={showEventDetail} onClose={() => {
            setShowEventDetail(false);
            setSelectedEvent(null);
        }} onEdit={handleEditEvent} onDelete={handleDeleteEvent} event={selectedEvent}/>

      <ConfirmModal isOpen={showDeleteModal} onClose={() => setShowDeleteModal(false)} onConfirm={handleConfirmDelete} title="Delete Event" description={`Are you sure you want to delete "${selectedEvent?.title}"? This action cannot be undone.`} confirmText="Delete" variant="danger" isLoading={isDeleting}/>
    </div>);
}
