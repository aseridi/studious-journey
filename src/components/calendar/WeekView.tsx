'use client';
import { useMemo } from 'react';
import { getWeekDays, getDayHours, formatTime, getEventPosition, getEventColor, type CalendarEvent, } from '@/lib/calendar-utils';
import { cn } from '@/lib/utils';
interface WeekViewProps {
    currentDate: Date;
    selectedDate?: Date;
    events: CalendarEvent[];
    onDateSelect: (date: Date) => void;
    onEventClick: (event: CalendarEvent) => void;
    onTimeSlotClick: (date: Date, hour: number) => void;
}
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export function WeekView({ currentDate, selectedDate, events, onDateSelect, onEventClick, onTimeSlotClick, }: WeekViewProps) {
    const days = useMemo(() => getWeekDays(currentDate, events, selectedDate), [currentDate, events, selectedDate]);
    const hours = getDayHours();
    const allDayEvents = useMemo(() => {
        return days.map((day) => day.events.filter((e) => e.is_all_day));
    }, [days]);
    const timedEvents = useMemo(() => {
        return days.map((day) => day.events.filter((e) => !e.is_all_day));
    }, [days]);
    const hasAllDayEvents = allDayEvents.some((dayEvents) => dayEvents.length > 0);
    return (<div className="bg-white rounded-xl border overflow-hidden">

      <div className="grid grid-cols-8 border-b">

        <div className="border-r"/>

        {days.map((day, index) => (<div key={day.date.toISOString()} onClick={() => onDateSelect(day.date)} className={cn('px-2 py-3 text-center cursor-pointer hover:bg-gray-50 transition-colors', day.isSelected && 'bg-blue-50')}>
            <div className="text-xs text-gray-500 uppercase">
              {WEEKDAYS[index]}
            </div>
            <div className={cn('w-8 h-8 mx-auto mt-1 flex items-center justify-center text-sm rounded-full', day.isToday && 'bg-blue-600 text-white font-medium', !day.isToday && 'text-gray-900')}>
              {day.date.getDate()}
            </div>
          </div>))}
      </div>

      {hasAllDayEvents && (<div className="grid grid-cols-8 border-b">
          <div className="p-2 text-xs text-gray-500 border-r">All Day</div>
          {allDayEvents.map((dayEvents, index) => (<div key={index} className="p-1 min-h-[40px] border-r last:border-r-0">
              {dayEvents.map((event) => (<button key={event.id} onClick={() => onEventClick(event)} className="w-full px-2 py-1 text-xs text-left rounded truncate mb-1 transition-opacity hover:opacity-80" style={{
                        backgroundColor: `${getEventColor(event)}20`,
                        color: getEventColor(event),
                    }}>
                  {event.title}
                </button>))}
            </div>))}
        </div>)}

      <div className="grid grid-cols-8 overflow-y-auto max-h-[600px]">

        <div className="border-r">
          {hours.map((hour) => (<div key={hour} className="h-[60px] px-2 text-xs text-gray-500 text-right pr-2 relative">
              <span className="absolute -top-2 right-2">{hour}</span>
            </div>))}
        </div>

        {days.map((day, dayIndex) => (<div key={day.date.toISOString()} className={cn('relative border-r last:border-r-0', day.isSelected && 'bg-blue-50/50')}>

            {hours.map((hour, hourIndex) => (<div key={hour} onClick={() => onTimeSlotClick(day.date, hourIndex)} className="h-[60px] border-b border-gray-100 hover:bg-gray-50 cursor-pointer transition-colors"/>))}

            {timedEvents[dayIndex].map((event) => {
                const { top, height } = getEventPosition(event);
                return (<button key={event.id} onClick={() => onEventClick(event)} className={cn('absolute left-1 right-1 px-2 py-1 text-xs text-left rounded overflow-hidden transition-opacity hover:opacity-90', event.is_assignment && 'border-l-2')} style={{
                        top: `${top}px`,
                        height: `${Math.max(height, 24)}px`,
                        backgroundColor: `${getEventColor(event)}20`,
                        color: getEventColor(event),
                        borderLeftColor: event.is_assignment
                            ? getEventColor(event)
                            : undefined,
                    }}>
                  <div className="font-medium truncate">{event.title}</div>
                  {height > 40 && (<div className="text-[10px] opacity-80">
                      {formatTime(event.start_time)}
                    </div>)}
                </button>);
            })}
          </div>))}
      </div>
    </div>);
}
