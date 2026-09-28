'use client';
import { useState, useCallback } from 'react';
import { formatDateKey, type CalendarEvent } from '@/lib/calendar-utils';
interface DragState {
    isDragging: boolean;
    draggedEvent: CalendarEvent | null;
    dragOverDate: string | null;
    dragOverHour: number | null;
}
interface UseDragDropOptions {
    onEventDrop: (event: CalendarEvent, newDate: Date, newHour?: number) => Promise<void>;
}
export function useCalendarDragDrop({ onEventDrop }: UseDragDropOptions) {
    const [dragState, setDragState] = useState<DragState>({
        isDragging: false,
        draggedEvent: null,
        dragOverDate: null,
        dragOverHour: null,
    });
    const handleDragStart = useCallback((e: React.DragEvent, event: CalendarEvent) => {
        if (event.is_assignment) {
            e.preventDefault();
            return;
        }
        e.dataTransfer.setData('text/plain', event.id);
        e.dataTransfer.effectAllowed = 'move';
        setDragState({
            isDragging: true,
            draggedEvent: event,
            dragOverDate: null,
            dragOverHour: null,
        });
    }, []);
    const handleDragOver = useCallback((e: React.DragEvent, date: Date, hour?: number) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        const dateKey = formatDateKey(date);
        setDragState((prev) => ({
            ...prev,
            dragOverDate: dateKey,
            dragOverHour: hour ?? null,
        }));
    }, []);
    const handleDragLeave = useCallback((e: React.DragEvent) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
            setDragState((prev) => ({
                ...prev,
                dragOverDate: null,
                dragOverHour: null,
            }));
        }
    }, []);
    const handleDrop = useCallback(async (e: React.DragEvent, date: Date, hour?: number) => {
        e.preventDefault();
        const { draggedEvent } = dragState;
        if (!draggedEvent || draggedEvent.is_assignment) {
            setDragState({
                isDragging: false,
                draggedEvent: null,
                dragOverDate: null,
                dragOverHour: null,
            });
            return;
        }
        try {
            await onEventDrop(draggedEvent, date, hour);
        }
        catch (error) {
            console.error('Error moving event:', error);
        }
        setDragState({
            isDragging: false,
            draggedEvent: null,
            dragOverDate: null,
            dragOverHour: null,
        });
    }, [dragState, onEventDrop]);
    const handleDragEnd = useCallback(() => {
        setDragState({
            isDragging: false,
            draggedEvent: null,
            dragOverDate: null,
            dragOverHour: null,
        });
    }, []);
    const isDragOver = useCallback((date: Date, hour?: number) => {
        const dateKey = formatDateKey(date);
        if (hour !== undefined) {
            return (dragState.dragOverDate === dateKey && dragState.dragOverHour === hour);
        }
        return dragState.dragOverDate === dateKey;
    }, [dragState.dragOverDate, dragState.dragOverHour]);
    return {
        isDragging: dragState.isDragging,
        draggedEvent: dragState.draggedEvent,
        handleDragStart,
        handleDragOver,
        handleDragLeave,
        handleDrop,
        handleDragEnd,
        isDragOver,
    };
}
