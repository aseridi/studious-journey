'use client';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { formatDisplayDate, type ViewMode } from '@/lib/calendar-utils';
import { cn } from '@/lib/utils';
interface CalendarHeaderProps {
    currentDate: Date;
    viewMode: ViewMode;
    onNavigate: (direction: 'prev' | 'next') => void;
    onToday: () => void;
    onViewModeChange: (mode: ViewMode) => void;
    onAddEvent: () => void;
}
export function CalendarHeader({ currentDate, viewMode, onNavigate, onToday, onViewModeChange, onAddEvent, }: CalendarHeaderProps) {
    const getTitle = () => {
        switch (viewMode) {
            case 'month':
                return formatDisplayDate(currentDate, 'month');
            case 'week':
                return formatDisplayDate(currentDate, 'month');
            case 'day':
                return formatDisplayDate(currentDate, 'full');
        }
    };
    return (<div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">

      <div className="flex items-center gap-4">
        <div className="flex items-center gap-1">
          <button onClick={() => onNavigate('prev')} className="p-2 hover:bg-gray-100 rounded-lg transition-colors" aria-label="Previous">
            <ChevronLeft className="w-5 h-5 text-gray-600"/>
          </button>
          <button onClick={() => onNavigate('next')} className="p-2 hover:bg-gray-100 rounded-lg transition-colors" aria-label="Next">
            <ChevronRight className="w-5 h-5 text-gray-600"/>
          </button>
        </div>

        <button onClick={onToday} className="px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-lg transition-colors">
          Today
        </button>

        <h2 className="text-xl font-semibold text-gray-900">{getTitle()}</h2>
      </div>

      <div className="flex items-center gap-3">

        <div className="flex items-center bg-gray-100 rounded-lg p-1">
          {(['month', 'week', 'day'] as ViewMode[]).map((mode) => (<button key={mode} onClick={() => onViewModeChange(mode)} className={cn('px-3 py-1.5 text-sm font-medium rounded-md transition-colors capitalize', viewMode === mode
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-600 hover:text-gray-900')}>
              {mode}
            </button>))}
        </div>

        <Button onClick={onAddEvent} className="gap-2">
          <Plus className="w-4 h-4"/>
          Add Event
        </Button>
      </div>
    </div>);
}
