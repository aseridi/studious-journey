'use client';
import { useMemo } from 'react';
import { getMonthDays, formatTime, formatDateKey, getEventColor, type CalendarEvent, } from '@/lib/calendar-utils';
import { cn } from '@/lib/utils';
interface MonthViewProps {
    currentDate: Date;
    selectedDate?: Date;
    events: CalendarEvent[];
    onDateSelect: (date: Date) => void;
    onEventClick: (event: CalendarEvent) => void;
    onEventDrop?: (event: CalendarEvent, newDate: Date) => void;
}
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export function MonthView({ currentDate, selectedDate, events, onDateSelect, onEventClick, onEventDrop, }: MonthViewProps) {
    const days = useMemo(() => getMonthDays(currentDate, events, selectedDate), [currentDate, events, selectedDate]);
    const weeks = useMemo(() => {
        const result: (typeof days)[] = [];
        for (let i = 0; i < days.length; i += 7) {
            result.push(days.slice(i, i + 7));
        }
        return result;
    }, [days]);
    const handleDragStart = (e: React.DragEvent, event: CalendarEvent) => {
        if (event.is_assignment) {
            e.preventDefault();
            return;
        }
        e.dataTransfer.setData('application/json', JSON.stringify(event));
        e.dataTransfer.effectAllowed = 'move';
        const target = e.target as HTMLElement;
        target.style.opacity = '0.5';
    };
    const handleDragEnd = (e: React.DragEvent) => {
        const target = e.target as HTMLElement;
        target.style.opacity = '1';
    };
    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
    };
    const handleDrop = (e: React.DragEvent, targetDate: Date) => {
        e.preventDefault();
        try {
            const eventData = e.dataTransfer.getData('application/json');
            if (!eventData || !onEventDrop)
                return;
            const event: CalendarEvent = JSON.parse(eventData);
            if (event.is_assignment)
                return;
            const originalDate = formatDateKey(new Date(event.start_time));
            const newDate = formatDateKey(targetDate);
            if (originalDate !== newDate) {
                onEventDrop(event, targetDate);
            }
        }
        catch (error) {
            console.error('Error handling drop:', error);
        }
    };
    return (<div className="bg-white rounded-xl border overflow-hidden">

      <div className="grid grid-cols-7 border-b">
        {WEEKDAYS.map((day) => (<div key={day} className="px-2 py-3 text-center text-sm font-medium text-gray-500">
            {day}
          </div>))}
      </div>

      <div className="divide-y">
        {weeks.map((week, weekIndex) => (<div key={weekIndex} className="grid grid-cols-7 divide-x">
            {week.map((day) => (<div key={day.date.toISOString()} onClick={() => onDateSelect(day.date)} onDragOver={handleDragOver} onDrop={(e) => handleDrop(e, day.date)} className={cn('min-h-[120px] p-2 cursor-pointer transition-colors', !day.isCurrentMonth && 'bg-gray-50', day.isSelected && 'bg-blue-50', 'hover:bg-gray-50')}>

                <div className="flex justify-end mb-1">
                  <span className={cn('w-7 h-7 flex items-center justify-center text-sm rounded-full', day.isToday && 'bg-blue-600 text-white font-medium', !day.isToday && !day.isCurrentMonth && 'text-gray-400', !day.isToday && day.isCurrentMonth && 'text-gray-900')}>
                    {day.date.getDate()}
                  </span>
                </div>

                <div className="space-y-1">
                  {day.events.slice(0, 3).map((event) => (<button key={event.id} draggable={!event.is_assignment} onDragStart={(e) => handleDragStart(e, event)} onDragEnd={handleDragEnd} onClick={(e) => {
                        e.stopPropagation();
                        onEventClick(event);
                    }} className={cn('w-full px-2 py-1 text-xs text-left rounded truncate transition-opacity hover:opacity-80', event.is_assignment ? 'border-l-2 cursor-default' : 'cursor-grab active:cursor-grabbing')} style={{
                        backgroundColor: `${getEventColor(event)}20`,
                        color: getEventColor(event),
                        borderLeftColor: event.is_assignment
                            ? getEventColor(event)
                            : undefined,
                    }} title={event.is_assignment ? 'Assignments cannot be moved (edit assignment to change due date)' : 'Drag to reschedule'}>
                      {!event.is_all_day && (<span className="font-medium">
                          {formatTime(event.start_time)}{' '}
                        </span>)}
                      {event.title}
                    </button>))}
                  {day.events.length > 3 && (<button onClick={(e) => {
                        e.stopPropagation();
                        onDateSelect(day.date);
                    }} className="w-full px-2 py-0.5 text-xs text-gray-500 hover:text-gray-700 text-left">
                      +{day.events.length - 3} more
                    </button>)}
                </div>
              </div>))}
          </div>))}
      </div>
    </div>);
}
