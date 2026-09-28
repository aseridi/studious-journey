'use client';
import { useMemo } from 'react';
import { getDayHours, formatTime, formatDisplayDate, formatDateKey, getEventPosition, getEventColor, type CalendarEvent, } from '@/lib/calendar-utils';
import { cn } from '@/lib/utils';
interface DayViewProps {
    currentDate: Date;
    events: CalendarEvent[];
    onEventClick: (event: CalendarEvent) => void;
    onTimeSlotClick: (date: Date, hour: number) => void;
}
export function DayView({ currentDate, events, onEventClick, onTimeSlotClick, }: DayViewProps) {
    const hours = getDayHours();
    const today = new Date();
    const isToday = formatDateKey(currentDate) === formatDateKey(today);
    const dayEvents = useMemo(() => {
        const dateKey = formatDateKey(currentDate);
        return events.filter((event) => {
            const eventDate = formatDateKey(new Date(event.start_time));
            return eventDate === dateKey;
        });
    }, [currentDate, events]);
    const allDayEvents = dayEvents.filter((e) => e.is_all_day);
    const timedEvents = dayEvents.filter((e) => !e.is_all_day);
    const nowPosition = useMemo(() => {
        if (!isToday)
            return null;
        const now = new Date();
        const minutes = now.getHours() * 60 + now.getMinutes();
        return (minutes / 60) * 60;
    }, [isToday]);
    return (<div className="bg-white rounded-xl border overflow-hidden">

      <div className="px-4 py-3 border-b">
        <h3 className={cn('text-lg font-semibold', isToday ? 'text-blue-600' : 'text-gray-900')}>
          {formatDisplayDate(currentDate, 'full')}
          {isToday && (<span className="ml-2 text-sm font-normal text-gray-500">
              (Today)
            </span>)}
        </h3>
      </div>

      {allDayEvents.length > 0 && (<div className="px-4 py-2 border-b bg-gray-50">
          <div className="text-xs text-gray-500 mb-2">All Day</div>
          <div className="space-y-1">
            {allDayEvents.map((event) => (<button key={event.id} onClick={() => onEventClick(event)} className="w-full px-3 py-2 text-sm text-left rounded transition-opacity hover:opacity-80" style={{
                    backgroundColor: `${getEventColor(event)}20`,
                    color: getEventColor(event),
                }}>
                <div className="font-medium">{event.title}</div>
                {event.location && (<div className="text-xs opacity-80 mt-0.5">
                    {event.location}
                  </div>)}
              </button>))}
          </div>
        </div>)}

      <div className="relative overflow-y-auto max-h-[600px]">

        {hours.map((hour, index) => (<div key={hour} className="flex border-b border-gray-100">

            <div className="w-20 flex-shrink-0 px-2 py-1 text-xs text-gray-500 text-right border-r">
              {hour}
            </div>

            <div onClick={() => onTimeSlotClick(currentDate, index)} className="flex-1 h-[60px] hover:bg-gray-50 cursor-pointer transition-colors"/>
          </div>))}

        {nowPosition !== null && (<div className="absolute left-20 right-0 flex items-center z-10 pointer-events-none" style={{ top: `${nowPosition}px` }}>
            <div className="w-2 h-2 bg-red-500 rounded-full -ml-1"/>
            <div className="flex-1 h-0.5 bg-red-500"/>
          </div>)}

        <div className="absolute left-20 right-2 top-0">
          {timedEvents.map((event) => {
            const { top, height } = getEventPosition(event);
            return (<button key={event.id} onClick={() => onEventClick(event)} className={cn('absolute left-2 right-2 px-3 py-2 text-left rounded overflow-hidden transition-opacity hover:opacity-90 z-20', event.is_assignment && 'border-l-4')} style={{
                    top: `${top}px`,
                    height: `${Math.max(height, 30)}px`,
                    backgroundColor: `${getEventColor(event)}20`,
                    color: getEventColor(event),
                    borderLeftColor: event.is_assignment
                        ? getEventColor(event)
                        : undefined,
                }}>
                <div className="font-medium truncate">{event.title}</div>
                {height > 50 && (<>
                    <div className="text-xs opacity-80">
                      {formatTime(event.start_time)}
                      {event.end_time && ` - ${formatTime(event.end_time)}`}
                    </div>
                    {event.location && height > 70 && (<div className="text-xs opacity-70 mt-1">
                        {event.location}
                      </div>)}
                  </>)}
              </button>);
        })}
        </div>
      </div>
    </div>);
}
