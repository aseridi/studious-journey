'use client';
import { useState, useRef, useEffect, useCallback, memo } from 'react';
import { Send, Bot, User, Loader2, BookOpen, ThumbsUp, ThumbsDown, Copy, Check, RefreshCw } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { cn } from '@/lib/utils';
export interface Message {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    timestamp: Date;
    helpful_rating?: number | null;
}
interface ChatInterfaceProps {
    sessionId?: string;
    courseId?: string;
    courseName?: string;
    courseColor?: string;
    initialMessages?: Message[];
    onSessionCreated?: (sessionId: string) => void;
    onNewMessage?: (message: Message) => void;
    suggestedQuestions?: string[];
}
const MessageItem = memo(function MessageItem({ message, courseColor, copiedId, onCopy, onRate, }: {
    message: Message;
    courseColor?: string;
    copiedId: string | null;
    onCopy: (content: string, messageId: string) => void;
    onRate: (messageId: string, rating: number) => void;
}) {
    return (<div className={cn('flex gap-3', message.role === 'user' ? 'justify-end' : 'justify-start')}>
      {message.role === 'assistant' && (<div className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center" style={{ backgroundColor: courseColor ? `${courseColor}20` : '#dbeafe' }}>
          <Bot className="w-4 h-4" style={{ color: courseColor || '#2563eb' }}/>
        </div>)}

      <div className="flex flex-col max-w-[80%]">
        <div className={cn('rounded-2xl px-4 py-2', message.role === 'user'
            ? 'bg-blue-600 text-white'
            : 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white')}>
          {message.role === 'assistant' ? (<div className="prose prose-sm max-w-none">
              <ReactMarkdown>{message.content}</ReactMarkdown>
            </div>) : (<p>{message.content}</p>)}
        </div>

        {message.role === 'assistant' && (<div className="flex items-center gap-1 mt-1 ml-1">
            <button onClick={() => onCopy(message.content, message.id)} className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors" title="Copy message">
              {copiedId === message.id ? (<Check className="w-3.5 h-3.5 text-green-500"/>) : (<Copy className="w-3.5 h-3.5"/>)}
            </button>
            <button onClick={() => onRate(message.id, message.helpful_rating === 1 ? 0 : 1)} className={cn('p-1 transition-colors', message.helpful_rating === 1
                ? 'text-green-500'
                : 'text-gray-400 hover:text-green-500')} title="Helpful">
              <ThumbsUp className="w-3.5 h-3.5"/>
            </button>
            <button onClick={() => onRate(message.id, message.helpful_rating === -1 ? 0 : -1)} className={cn('p-1 transition-colors', message.helpful_rating === -1
                ? 'text-red-500'
                : 'text-gray-400 hover:text-red-500')} title="Not helpful">
              <ThumbsDown className="w-3.5 h-3.5"/>
            </button>
          </div>)}
      </div>

      {message.role === 'user' && (<div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center">
          <User className="w-4 h-4 text-white"/>
        </div>)}
    </div>);
});
export function ChatInterface({ sessionId: initialSessionId, courseId, courseName, courseColor, initialMessages = [], onSessionCreated, onNewMessage, suggestedQuestions }: ChatInterfaceProps) {
    const [messages, setMessages] = useState<Message[]>(initialMessages);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [streamingContent, setStreamingContent] = useState('');
    const [sessionId, setSessionId] = useState<string | undefined>(initialSessionId);
    const [copiedId, setCopiedId] = useState<string | null>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const copyTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const scrollRafRef = useRef<number | null>(null);
    useEffect(() => {
        setMessages(initialMessages);
    }, [initialMessages]);
    useEffect(() => {
        setSessionId(initialSessionId);
    }, [initialSessionId]);
    const scrollToBottom = useCallback(() => {
        if (scrollRafRef.current) {
            cancelAnimationFrame(scrollRafRef.current);
        }
        scrollRafRef.current = requestAnimationFrame(() => {
            messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        });
    }, []);
    useEffect(() => {
        scrollToBottom();
    }, [messages, streamingContent, scrollToBottom]);
    useEffect(() => {
        return () => {
            if (copyTimeoutRef.current)
                clearTimeout(copyTimeoutRef.current);
            if (scrollRafRef.current)
                cancelAnimationFrame(scrollRafRef.current);
        };
    }, []);
    const handleSubmit = useCallback(async (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim() || isLoading)
            return;
        const userMessage: Message = {
            id: crypto.randomUUID(),
            role: 'user',
            content: input.trim(),
            timestamp: new Date()
        };
        setMessages(prev => [...prev, userMessage]);
        setInput('');
        setIsLoading(true);
        setStreamingContent('');
        try {
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    message: userMessage.content,
                    sessionId,
                    courseId
                })
            });
            if (!response.ok)
                throw new Error('Chat request failed');
            const reader = response.body?.getReader();
            const decoder = new TextDecoder();
            if (!reader)
                throw new Error('No response body');
            let fullContent = '';
            let newSessionId: string | undefined;
            while (true) {
                const { done, value } = await reader.read();
                if (done)
                    break;
                const chunk = decoder.decode(value);
                const lines = chunk.split('\n');
                for (const line of lines) {
                    if (line.startsWith('data: ')) {
                        const data = line.slice(6);
                        if (data === '[DONE]')
                            continue;
                        try {
                            const parsed = JSON.parse(data);
                            if (parsed.content) {
                                fullContent += parsed.content;
                                setStreamingContent(fullContent);
                            }
                            if (parsed.sessionId && !sessionId) {
                                newSessionId = parsed.sessionId;
                            }
                        }
                        catch {
                        }
                    }
                }
            }
            if (newSessionId) {
                setSessionId(newSessionId);
                onSessionCreated?.(newSessionId);
            }
            const assistantMessage: Message = {
                id: crypto.randomUUID(),
                role: 'assistant',
                content: fullContent,
                timestamp: new Date()
            };
            setMessages(prev => [...prev, assistantMessage]);
            setStreamingContent('');
            onNewMessage?.(assistantMessage);
        }
        catch (error) {
            console.error('Chat error:', error);
            setMessages(prev => [...prev, {
                    id: crypto.randomUUID(),
                    role: 'assistant',
                    content: 'Sorry, I encountered an error. Please try again.',
                    timestamp: new Date()
                }]);
        }
        finally {
            setIsLoading(false);
        }
    }, [input, isLoading, sessionId, courseId, onSessionCreated, onNewMessage]);
    const handleRate = useCallback(async (messageId: string, rating: number) => {
        setMessages(prev => prev.map(msg => msg.id === messageId ? { ...msg, helpful_rating: rating } : msg));
        try {
            const response = await fetch(`/api/chat/messages/${messageId}/rate`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ rating })
            });
            if (!response.ok) {
                setMessages(prev => prev.map(msg => msg.id === messageId ? { ...msg, helpful_rating: null } : msg));
            }
        }
        catch (error) {
            console.error('Error rating message:', error);
        }
    }, []);
    const handleCopy = useCallback(async (content: string, messageId: string) => {
        await navigator.clipboard.writeText(content);
        setCopiedId(messageId);
        if (copyTimeoutRef.current)
            clearTimeout(copyTimeoutRef.current);
        copyTimeoutRef.current = setTimeout(() => setCopiedId(null), 2000);
    }, []);
    const handleSuggestionClick = useCallback((suggestion: string) => {
        setInput(suggestion);
    }, []);
    const defaultSuggestions = suggestedQuestions || [
        "What's due this week?",
        "Help me understand recursion",
        "Quiz me on recent topics"
    ];
    return (<div className="flex flex-col h-full bg-white dark:bg-gray-800 rounded-lg shadow-sm border dark:border-gray-700">

      <div className="flex items-center gap-3 px-4 py-3 border-b bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-gray-800 dark:to-gray-800 dark:border-gray-700">
        <div className="p-2 rounded-lg" style={{ backgroundColor: courseColor ? `${courseColor}20` : '#dbeafe' }}>
          <Bot className="w-5 h-5" style={{ color: courseColor || '#2563eb' }}/>
        </div>
        <div className="flex-1">
          <h2 className="font-semibold text-gray-900 dark:text-white">StudyBuddy</h2>
          {courseName && (<p className="text-sm text-gray-500 dark:text-gray-400 flex items-center gap-1">
              <BookOpen className="w-3 h-3"/>
              {courseName}
            </p>)}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && !isLoading && (<div className="text-center py-12">
            <Bot className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-4"/>
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
              Hey! I&apos;m your StudyBuddy
            </h3>
            <p className="text-gray-500 dark:text-gray-400 max-w-md mx-auto">
              {courseName
                ? `I'm here to help you with ${courseName}. Ask me anything!`
                : "I know your courses, deadlines, and what you're working on. Ask me anything about your studies!"}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {defaultSuggestions.map((suggestion) => (<button key={suggestion} onClick={() => handleSuggestionClick(suggestion)} className="px-3 py-1.5 text-sm bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-full text-gray-700 dark:text-gray-300 transition-colors">
                  {suggestion}
                </button>))}
            </div>
          </div>)}

        {messages.map((message) => (<MessageItem key={message.id} message={message} courseColor={courseColor} copiedId={copiedId} onCopy={handleCopy} onRate={handleRate}/>))}

        {isLoading && streamingContent && (<div className="flex gap-3 justify-start">
            <div className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center" style={{ backgroundColor: courseColor ? `${courseColor}20` : '#dbeafe' }}>
              <Bot className="w-4 h-4" style={{ color: courseColor || '#2563eb' }}/>
            </div>
            <div className="max-w-[80%] rounded-2xl px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white">
              <div className="prose prose-sm max-w-none">
                <ReactMarkdown>{streamingContent}</ReactMarkdown>
              </div>
            </div>
          </div>)}

        {isLoading && !streamingContent && (<div className="flex gap-3 justify-start">
            <div className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center" style={{ backgroundColor: courseColor ? `${courseColor}20` : '#dbeafe' }}>
              <Bot className="w-4 h-4" style={{ color: courseColor || '#2563eb' }}/>
            </div>
            <div className="rounded-2xl px-4 py-3 bg-gray-100 dark:bg-gray-700">
              <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400">
                <Loader2 className="w-4 h-4 animate-spin"/>
                <span className="text-sm">Thinking...</span>
              </div>
            </div>
          </div>)}

        <div ref={messagesEndRef}/>
      </div>

      <form onSubmit={handleSubmit} className="p-4 border-t dark:border-gray-700">
        <div className="flex gap-2">
          <input type="text" value={input} onChange={(e) => setInput(e.target.value)} placeholder={courseName ? `Ask about ${courseName}...` : "Ask me anything about your studies..."} className="flex-1 px-4 py-2 border dark:border-gray-600 dark:bg-gray-900 dark:text-white rounded-full focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent" disabled={isLoading}/>
          <button type="submit" disabled={!input.trim() || isLoading} className="p-2 bg-blue-600 text-white rounded-full hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
            <Send className="w-5 h-5"/>
          </button>
        </div>
      </form>
    </div>);
}
