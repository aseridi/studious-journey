'use client';
import { useState, useEffect, useRef } from 'react';
import { iconForNotification } from '@/lib/type-icons';
import Link from 'next/link';
import { Bell, Check, Loader2, X } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { notificationTypeColors, type NotificationType, } from '@/lib/validations/notification';
import { cn } from '@/lib/utils';
import type { Notification } from '@/types/database';
export function NotificationBell() {
    const { user } = useAuth();
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [isOpen, setIsOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);
    const fetchNotifications = async () => {
        if (!user)
            return;
        try {
            const response = await fetch('/api/notifications?limit=10');
            const data = await response.json();
            if (response.ok) {
                setNotifications(data.notifications);
                setUnreadCount(data.unreadCount);
            }
        }
        catch (error) {
            console.error('Error fetching notifications:', error);
        }
    };
    useEffect(() => {
        fetchNotifications();
        if (user) {
            fetch('/api/notifications/generate', { method: 'POST' })
                .then(() => fetchNotifications())
                .catch(console.error);
        }
        const interval = setInterval(fetchNotifications, 5 * 60 * 1000);
        return () => clearInterval(interval);
    }, [user]);
    const markAllAsRead = async () => {
        setIsLoading(true);
        try {
            const response = await fetch('/api/notifications', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ markAllRead: true }),
            });
            if (response.ok) {
                setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
                setUnreadCount(0);
            }
        }
        catch (error) {
            console.error('Error marking all as read:', error);
        }
        finally {
            setIsLoading(false);
        }
    };
    const markAsRead = async (id: string) => {
        try {
            await fetch('/api/notifications', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ids: [id] }),
            });
            setNotifications(prev => prev.map(n => (n.id === id ? { ...n, is_read: true } : n)));
            setUnreadCount(prev => Math.max(0, prev - 1));
        }
        catch (error) {
            console.error('Error marking as read:', error);
        }
    };
    const formatTime = (dateString: string) => {
        const date = new Date(dateString);
        const now = new Date();
        const diff = now.getTime() - date.getTime();
        const minutes = Math.floor(diff / 60000);
        const hours = Math.floor(minutes / 60);
        const days = Math.floor(hours / 24);
        if (days > 0)
            return `${days}d ago`;
        if (hours > 0)
            return `${hours}h ago`;
        if (minutes > 0)
            return `${minutes}m ago`;
        return 'Just now';
    };
    return (<div className="relative" ref={dropdownRef}>
      <button onClick={() => setIsOpen(!isOpen)} className="relative p-2 hover:bg-gray-100 rounded-lg transition-colors">
        <Bell className="w-5 h-5 text-gray-600"/>
        {unreadCount > 0 && (<span className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>)}
      </button>

      {isOpen && (<div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-lg border overflow-hidden z-50">

          <div className="flex items-center justify-between p-3 border-b bg-gray-50">
            <h3 className="font-semibold text-gray-900">Notifications</h3>
            {unreadCount > 0 && (<button onClick={markAllAsRead} disabled={isLoading} className="text-xs text-blue-600 hover:underline flex items-center gap-1">
                {isLoading ? (<Loader2 className="w-3 h-3 animate-spin"/>) : (<Check className="w-3 h-3"/>)}
                Mark all read
              </button>)}
          </div>

          <div className="max-h-96 overflow-y-auto">
            {notifications.length > 0 ? (notifications.map((notification) => {
                const type = notification.notification_type as NotificationType;
                const Icon = iconForNotification(type);
                const color = notificationTypeColors[type] || '#6B7280';
                return (<div key={notification.id} className={cn('p-3 border-b last:border-b-0 hover:bg-gray-50 transition-colors', !notification.is_read && 'bg-blue-50')}>
                    <div className="flex gap-3">
                      <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-sm" style={{ backgroundColor: `${color}20` }}>
                        <Icon className="w-4 h-4" style={{ color }}/>
                      </div>
                      <div className="flex-1 min-w-0">
                        {notification.link ? (<Link href={notification.link} onClick={() => {
                            if (!notification.is_read) {
                                markAsRead(notification.id);
                            }
                            setIsOpen(false);
                        }} className="block">
                            <p className="text-sm font-medium text-gray-900 truncate">
                              {notification.title}
                            </p>
                            <p className="text-xs text-gray-600 line-clamp-2 mt-0.5">
                              {notification.message}
                            </p>
                          </Link>) : (<>
                            <p className="text-sm font-medium text-gray-900 truncate">
                              {notification.title}
                            </p>
                            <p className="text-xs text-gray-600 line-clamp-2 mt-0.5">
                              {notification.message}
                            </p>
                          </>)}
                        <p className="text-xs text-gray-400 mt-1">
                          {formatTime(notification.created_at ?? '')}
                        </p>
                      </div>
                      {!notification.is_read && (<button onClick={(e) => {
                            e.stopPropagation();
                            markAsRead(notification.id);
                        }} className="p-1 hover:bg-gray-200 rounded transition-colors">
                          <X className="w-3 h-3 text-gray-400"/>
                        </button>)}
                    </div>
                  </div>);
            })) : (<div className="p-6 text-center">
                <Bell className="w-8 h-8 text-gray-300 mx-auto mb-2"/>
                <p className="text-sm text-gray-500">No notifications yet</p>
              </div>)}
          </div>

          {notifications.length > 0 && (<div className="p-2 border-t bg-gray-50">
              <Link href="/notifications" onClick={() => setIsOpen(false)} className="block text-center text-sm text-blue-600 hover:underline py-1">
                View all notifications
              </Link>
            </div>)}
        </div>)}
    </div>);
}
