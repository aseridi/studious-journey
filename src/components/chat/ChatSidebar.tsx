'use client';
import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { Plus, MessageSquare, Trash2, MoreVertical, BookOpen, Search, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn, courseColor } from '@/lib/utils';
import type { ChatSession, Course } from '@/types/database';
interface ChatSessionWithCourse extends ChatSession {
    courses?: Pick<Course, 'name' | 'code' | 'color'> | null;
}
interface ChatSidebarProps {
    sessions: ChatSessionWithCourse[];
    courses: Course[];
    selectedSessionId?: string;
    selectedCourseFilter?: string;
    isLoading?: boolean;
    isCollapsed?: boolean;
    onSelectSession: (sessionId: string) => void;
    onNewChat: (courseId?: string) => void;
    onDeleteSession: (sessionId: string) => void;
    onCourseFilterChange: (courseId: string | undefined) => void;
    onToggleCollapse?: () => void;
}
export function ChatSidebar({ sessions, courses, selectedSessionId, selectedCourseFilter, isLoading, isCollapsed = false, onSelectSession, onNewChat, onDeleteSession, onCourseFilterChange, onToggleCollapse }: ChatSidebarProps) {
    const [searchQuery, setSearchQuery] = useState('');
    const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
    const deleteTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    useEffect(() => {
        return () => {
            if (deleteTimeoutRef.current)
                clearTimeout(deleteTimeoutRef.current);
        };
    }, []);
    const filteredSessions = useMemo(() => {
        if (!searchQuery)
            return sessions;
        const query = searchQuery.toLowerCase();
        return sessions.filter(session => session.title?.toLowerCase().includes(query) ||
            session.topics_discussed?.some(t => t.toLowerCase().includes(query)));
    }, [sessions, searchQuery]);
    const getSessionPreview = useCallback((session: ChatSessionWithCourse) => {
        if (session.title)
            return session.title;
        if (session.topics_discussed?.length)
            return session.topics_discussed[0];
        return 'New conversation';
    }, []);
    const handleDelete = useCallback((e: React.MouseEvent, sessionId: string) => {
        e.stopPropagation();
        if (deleteConfirm === sessionId) {
            onDeleteSession(sessionId);
            setDeleteConfirm(null);
            if (deleteTimeoutRef.current)
                clearTimeout(deleteTimeoutRef.current);
        }
        else {
            setDeleteConfirm(sessionId);
            if (deleteTimeoutRef.current)
                clearTimeout(deleteTimeoutRef.current);
            deleteTimeoutRef.current = setTimeout(() => setDeleteConfirm(null), 3000);
        }
    }, [deleteConfirm, onDeleteSession]);
    const handleSearchChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        setSearchQuery(e.target.value);
    }, []);
    const handleClearSearch = useCallback(() => {
        setSearchQuery('');
    }, []);
    const handleCourseChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
        onCourseFilterChange(e.target.value || undefined);
    }, [onCourseFilterChange]);
    const handleNewChatClick = useCallback(() => {
        onNewChat(selectedCourseFilter);
    }, [onNewChat, selectedCourseFilter]);
    const handleNewChatCollapsed = useCallback(() => {
        onNewChat();
    }, [onNewChat]);
    const handleStartNewChat = useCallback(() => {
        onNewChat();
    }, [onNewChat]);
    if (isCollapsed) {
        return (<div className="w-12 border-r dark:border-gray-700 bg-gray-50 dark:bg-gray-900 flex flex-col items-center py-4 gap-2">
        <button onClick={onToggleCollapse} className="p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition-colors" title="Expand sidebar">
          <ChevronRight className="w-5 h-5 text-gray-600 dark:text-gray-400"/>
        </button>
        <button onClick={handleNewChatCollapsed} className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors" title="New chat">
          <Plus className="w-5 h-5"/>
        </button>
        <div className="flex-1 overflow-y-auto w-full px-1 space-y-1">
          {filteredSessions.slice(0, 10).map(session => (<button key={session.id} onClick={() => onSelectSession(session.id)} className={cn('w-full p-2 rounded-lg transition-colors', selectedSessionId === session.id
                    ? 'bg-blue-100 dark:bg-blue-900/30'
                    : 'hover:bg-gray-200 dark:hover:bg-gray-700')} title={getSessionPreview(session)}>
              <MessageSquare className="w-5 h-5 mx-auto" style={{ color: session.courses?.color || '#6b7280' }}/>
            </button>))}
        </div>
      </div>);
    }
    return (<div className="w-72 border-r dark:border-gray-700 bg-gray-50 dark:bg-gray-900 flex flex-col h-full">

      <div className="p-4 border-b dark:border-gray-700 bg-white dark:bg-gray-800">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-gray-900 dark:text-white">Chat History</h2>
          {onToggleCollapse && (<button onClick={onToggleCollapse} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors" title="Collapse sidebar">
              <ChevronLeft className="w-4 h-4 text-gray-500 dark:text-gray-400"/>
            </button>)}
        </div>
        <button onClick={handleNewChatClick} className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
          <Plus className="w-4 h-4"/>
          New Chat
        </button>
      </div>

      <div className="p-3 border-b dark:border-gray-700">
        <select value={selectedCourseFilter || ''} onChange={handleCourseChange} className="w-full px-3 py-2 text-sm border dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-800 dark:text-white">
          <option value="">All Courses</option>
          {courses.map(course => (<option key={course.id} value={course.id}>
              {course.code ? `${course.code} - ` : ''}{course.name}
            </option>))}
        </select>
      </div>

      <div className="p-3 border-b dark:border-gray-700">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"/>
          <input type="text" value={searchQuery} onChange={handleSearchChange} placeholder="Search conversations..." className="w-full pl-9 pr-8 py-2 text-sm border dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-800 dark:text-white"/>
          {searchQuery && (<button onClick={handleClearSearch} className="absolute right-2 top-1/2 -translate-y-1/2 p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded">
              <X className="w-3 h-3 text-gray-400"/>
            </button>)}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        {isLoading ? (<div className="space-y-2">
            {[1, 2, 3].map(i => (<div key={i} className="p-3 rounded-lg bg-gray-100 dark:bg-gray-700 animate-pulse">
                <div className="h-4 bg-gray-200 dark:bg-gray-600 rounded w-3/4 mb-2"/>
                <div className="h-3 bg-gray-200 dark:bg-gray-600 rounded w-1/2"/>
              </div>))}
          </div>) : filteredSessions.length > 0 ? (<div className="space-y-1">
            {filteredSessions.map(session => (<div key={session.id} onClick={() => onSelectSession(session.id)} className={cn('group p-3 rounded-lg cursor-pointer transition-colors', selectedSessionId === session.id
                    ? 'bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800'
                    : 'hover:bg-gray-100 dark:hover:bg-gray-800')}>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      {session.courses && (<span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: courseColor(session.courses.color) }}/>)}
                      <span className="text-sm font-medium text-gray-900 dark:text-white truncate">
                        {getSessionPreview(session)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                      {session.courses && (<span className="flex items-center gap-1 truncate">
                          <BookOpen className="w-3 h-3"/>
                          {session.courses.code || session.courses.name}
                        </span>)}
                      <span>
                        {formatDistanceToNow(new Date(session.updated_at ?? Date.now()), { addSuffix: true })}
                      </span>
                    </div>
                  </div>
                  <button onClick={(e) => handleDelete(e, session.id)} className={cn('p-1 rounded transition-colors flex-shrink-0', deleteConfirm === session.id
                    ? 'bg-red-100 text-red-600'
                    : 'opacity-0 group-hover:opacity-100 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-400')} title={deleteConfirm === session.id ? 'Click again to confirm' : 'Delete conversation'}>
                    <Trash2 className="w-4 h-4"/>
                  </button>
                </div>
                {session.topics_discussed && session.topics_discussed.length > 0 && (<div className="mt-2 flex flex-wrap gap-1">
                    {session.topics_discussed.slice(0, 3).map((topic, i) => (<span key={i} className="px-1.5 py-0.5 text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 rounded">
                        {topic}
                      </span>))}
                  </div>)}
              </div>))}
          </div>) : (<div className="text-center py-8 text-gray-500 dark:text-gray-400">
            <MessageSquare className="w-8 h-8 mx-auto mb-2 text-gray-300 dark:text-gray-600"/>
            <p className="text-sm">
              {searchQuery
                ? 'No conversations found'
                : 'No conversations yet'}
            </p>
            {!searchQuery && (<button onClick={handleStartNewChat} className="mt-2 text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300">
                Start a new chat
              </button>)}
          </div>)}
      </div>
    </div>);
}
