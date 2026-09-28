'use client';
import { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { ChatInterface, Message } from '@/components/chat/ChatInterface';
import { ChatSidebar } from '@/components/chat/ChatSidebar';
import { useAuth } from '@/contexts/AuthContext';
import { createClient } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';
import type { ChatSession, Course, ChatMessage } from '@/types/database';
interface ChatSessionWithCourse extends ChatSession {
    courses?: Pick<Course, 'name' | 'code' | 'color'> | null;
}
export default function ChatPage() {
    const { user } = useAuth();
    const router = useRouter();
    const searchParams = useSearchParams();
    const initialSessionId = searchParams.get('session') || undefined;
    const initialCourseId = searchParams.get('course') || undefined;
    const [sessions, setSessions] = useState<ChatSessionWithCourse[]>([]);
    const [courses, setCourses] = useState<Course[]>([]);
    const [selectedSessionId, setSelectedSessionId] = useState<string | undefined>(initialSessionId);
    const [selectedCourseFilter, setSelectedCourseFilter] = useState<string | undefined>(initialCourseId);
    const [currentSession, setCurrentSession] = useState<ChatSessionWithCourse | null>(null);
    const [currentMessages, setCurrentMessages] = useState<Message[]>([]);
    const [isLoadingSessions, setIsLoadingSessions] = useState(true);
    const [isLoadingMessages, setIsLoadingMessages] = useState(false);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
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
    const fetchSessions = useCallback(async () => {
        if (!user)
            return;
        setIsLoadingSessions(true);
        try {
            const params = new URLSearchParams();
            if (selectedCourseFilter)
                params.append('courseId', selectedCourseFilter);
            const response = await fetch(`/api/chat/sessions?${params}`);
            const data = await response.json();
            if (response.ok) {
                setSessions(data.sessions || []);
            }
        }
        catch (error) {
            console.error('Error fetching sessions:', error);
        }
        finally {
            setIsLoadingSessions(false);
        }
    }, [user, selectedCourseFilter]);
    useEffect(() => {
        fetchSessions();
    }, [fetchSessions]);
    useEffect(() => {
        const loadSession = async () => {
            if (!selectedSessionId) {
                setCurrentSession(null);
                setCurrentMessages([]);
                return;
            }
            setIsLoadingMessages(true);
            try {
                const response = await fetch(`/api/chat/sessions/${selectedSessionId}`);
                const data = await response.json();
                if (response.ok) {
                    setCurrentSession(data.session);
                    const messages: Message[] = (data.messages || [])
                        .filter((m: ChatMessage) => m.role !== 'system')
                        .map((m: ChatMessage) => ({
                        id: m.id,
                        role: m.role as 'user' | 'assistant',
                        content: m.content,
                        timestamp: new Date(m.created_at ?? Date.now()),
                        helpful_rating: m.helpful_rating
                    }));
                    setCurrentMessages(messages);
                }
            }
            catch (error) {
                console.error('Error loading session:', error);
            }
            finally {
                setIsLoadingMessages(false);
            }
        };
        loadSession();
    }, [selectedSessionId]);
    useEffect(() => {
        const params = new URLSearchParams();
        if (selectedSessionId)
            params.set('session', selectedSessionId);
        if (selectedCourseFilter)
            params.set('course', selectedCourseFilter);
        const newUrl = params.toString() ? `?${params.toString()}` : '/chat';
        router.replace(newUrl, { scroll: false });
    }, [selectedSessionId, selectedCourseFilter, router]);
    const handleSelectSession = useCallback((sessionId: string) => {
        setSelectedSessionId(sessionId);
        setMobileSidebarOpen(false);
    }, []);
    const handleNewChat = useCallback(async (courseId?: string) => {
        setSelectedSessionId(undefined);
        setCurrentSession(null);
        setCurrentMessages([]);
        if (courseId) {
            setSelectedCourseFilter(courseId);
        }
        setMobileSidebarOpen(false);
    }, []);
    const handleDeleteSession = useCallback(async (sessionId: string) => {
        try {
            const response = await fetch(`/api/chat/sessions/${sessionId}`, {
                method: 'DELETE'
            });
            if (response.ok) {
                setSessions(prev => prev.filter(s => s.id !== sessionId));
                setSelectedSessionId(prev => {
                    if (prev === sessionId) {
                        setCurrentSession(null);
                        setCurrentMessages([]);
                        return undefined;
                    }
                    return prev;
                });
            }
        }
        catch (error) {
            console.error('Error deleting session:', error);
        }
    }, []);
    const handleCourseFilterChange = useCallback((courseId: string | undefined) => {
        setSelectedCourseFilter(courseId);
    }, []);
    const handleSessionCreated = useCallback((newSessionId: string) => {
        setSelectedSessionId(newSessionId);
        fetchSessions();
    }, [fetchSessions]);
    const handleToggleCollapse = useCallback(() => {
        setSidebarCollapsed(prev => !prev);
    }, []);
    const handleToggleMobileSidebar = useCallback(() => {
        setMobileSidebarOpen(prev => !prev);
    }, []);
    const handleCloseMobileSidebar = useCallback(() => {
        setMobileSidebarOpen(false);
    }, []);
    const currentCourse = useMemo(() => {
        return currentSession?.courses ||
            (selectedCourseFilter ? courses.find(c => c.id === selectedCourseFilter) : undefined);
    }, [currentSession?.courses, selectedCourseFilter, courses]);
    const suggestedQuestions = useMemo(() => {
        const suggestions = ["What's due this week?"];
        if (currentCourse) {
            suggestions.push(`Explain the key concepts in ${currentCourse.name}`);
            suggestions.push(`Quiz me on ${currentCourse.name}`);
        }
        else if (courses.length > 0) {
            suggestions.push("Help me prioritize my assignments");
            suggestions.push("Quiz me on my recent topics");
        }
        else {
            suggestions.push("How do I get started?");
            suggestions.push("Help me set up my first course");
        }
        return suggestions;
    }, [currentCourse, courses.length]);
    return (<div className="flex h-[calc(100vh-8rem)] -mx-6 -my-6">

      <button onClick={handleToggleMobileSidebar} className="lg:hidden fixed top-20 left-4 z-50 p-2 bg-white dark:bg-gray-800 rounded-lg shadow-md border dark:border-gray-700">
        {mobileSidebarOpen ? (<X className="w-5 h-5"/>) : (<Menu className="w-5 h-5"/>)}
      </button>

      <div className="hidden lg:block">
        <ChatSidebar sessions={sessions} courses={courses} selectedSessionId={selectedSessionId} selectedCourseFilter={selectedCourseFilter} isLoading={isLoadingSessions} isCollapsed={sidebarCollapsed} onSelectSession={handleSelectSession} onNewChat={handleNewChat} onDeleteSession={handleDeleteSession} onCourseFilterChange={handleCourseFilterChange} onToggleCollapse={handleToggleCollapse}/>
      </div>

      <div className={cn('lg:hidden fixed inset-y-0 left-0 z-40 transform transition-transform duration-200', mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full')}>
        <ChatSidebar sessions={sessions} courses={courses} selectedSessionId={selectedSessionId} selectedCourseFilter={selectedCourseFilter} isLoading={isLoadingSessions} onSelectSession={handleSelectSession} onNewChat={handleNewChat} onDeleteSession={handleDeleteSession} onCourseFilterChange={handleCourseFilterChange}/>
      </div>

      {mobileSidebarOpen && (<div className="lg:hidden fixed inset-0 bg-black/50 z-30" onClick={handleCloseMobileSidebar}/>)}

      <div className="flex-1 flex flex-col min-w-0">
        {isLoadingMessages ? (<div className="flex-1 flex items-center justify-center">
            <div className="text-gray-500 dark:text-gray-400">Loading conversation...</div>
          </div>) : (<ChatInterface sessionId={selectedSessionId} courseId={selectedCourseFilter || currentSession?.course_id || undefined} courseName={currentCourse?.name} courseColor={currentCourse?.color ?? undefined} initialMessages={currentMessages} onSessionCreated={handleSessionCreated} suggestedQuestions={suggestedQuestions}/>)}
      </div>
    </div>);
}
