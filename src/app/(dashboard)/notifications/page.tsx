'use client';
import { useEffect, useState, useCallback } from 'react';
import { iconForNotification } from '@/lib/type-icons';
import Link from 'next/link';
import { Bell, Check, CheckCheck, Trash2, Loader2, Filter, RefreshCw, } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/Button';
import { notificationTypes, notificationTypeLabels, notificationTypeColors, type NotificationType, } from '@/lib/validations/notification';
import { deliveryStatus, deliveryLabel, explainDeliveryError, countNeedingAttention, } from '@/lib/notifications/status';
import { cn } from '@/lib/utils';
import type { Notification } from '@/types/database';
export default function NotificationsPage() {
    const { user } = useAuth();
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isGenerating, setIsGenerating] = useState(false);
    const [filter, setFilter] = useState<'all' | 'unread'>('all');
    const [typeFilter, setTypeFilter] = useState<string>('');
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const fetchNotifications = useCallback(async () => {
        if (!user)
            return;
        try {
            const params = new URLSearchParams({ limit: '100' });
            if (filter === 'unread')
                params.set('isRead', 'false');
            const response = await fetch(`/api/notifications?${params.toString()}`);
            const data = await response.json();
            if (response.ok) {
                setNotifications(data.notifications);
            }
        }
        catch (error) {
            console.error('Error fetching notifications:', error);
        }
        finally {
            setIsLoading(false);
        }
    }, [user, filter]);
    useEffect(() => {
        fetchNotifications();
    }, [fetchNotifications]);
    const generateNotifications = async () => {
        setIsGenerating(true);
        try {
            const response = await fetch('/api/notifications/generate', {
                method: 'POST',
            });
            const data = await response.json();
            if (response.ok) {
                fetchNotifications();
            }
        }
        catch (error) {
            console.error('Error generating notifications:', error);
        }
        finally {
            setIsGenerating(false);
        }
    };
    const markAsRead = async (ids: string[]) => {
        try {
            await fetch('/api/notifications', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ ids }),
            });
            setNotifications(prev => prev.map(n => (ids.includes(n.id) ? { ...n, is_read: true } : n)));
            setSelectedIds(new Set());
        }
        catch (error) {
            console.error('Error marking as read:', error);
        }
    };
    const markAllAsRead = async () => {
        try {
            await fetch('/api/notifications', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ markAllRead: true }),
            });
            setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
        }
        catch (error) {
            console.error('Error marking all as read:', error);
        }
    };
    const deleteNotification = async (id: string) => {
        try {
            await fetch(`/api/notifications/${id}`, { method: 'DELETE' });
            setNotifications(prev => prev.filter(n => n.id !== id));
            selectedIds.delete(id);
            setSelectedIds(new Set(selectedIds));
        }
        catch (error) {
            console.error('Error deleting notification:', error);
        }
    };
    const toggleSelect = (id: string) => {
        const newSelected = new Set(selectedIds);
        if (newSelected.has(id)) {
            newSelected.delete(id);
        }
        else {
            newSelected.add(id);
        }
        setSelectedIds(newSelected);
    };
    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        const now = new Date();
        const diff = now.getTime() - date.getTime();
        const minutes = Math.floor(diff / 60000);
        const hours = Math.floor(minutes / 60);
        const days = Math.floor(hours / 24);
        if (days > 7) {
            return date.toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
            });
        }
        if (days > 0)
            return `${days} day${days > 1 ? 's' : ''} ago`;
        if (hours > 0)
            return `${hours} hour${hours > 1 ? 's' : ''} ago`;
        if (minutes > 0)
            return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
        return 'Just now';
    };
    const filteredNotifications = notifications.filter((n) => {
        if (typeFilter && n.notification_type !== typeFilter)
            return false;
        return true;
    });
    const unreadCount = notifications.filter((n) => !n.is_read).length;
    if (isLoading) {
        return (<div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600"/>
      </div>);
    }
    const undelivered = countNeedingAttention(notifications);
    return (<div className="space-y-6">

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Notifications</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            {unreadCount > 0
            ? `You have ${unreadCount} unread notification${unreadCount > 1 ? 's' : ''}`
            : 'All caught up!'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={generateNotifications} disabled={isGenerating} className="gap-2">
            <RefreshCw className={cn('w-4 h-4', isGenerating && 'animate-spin')}/>
            Check for new
          </Button>
          {unreadCount > 0 && (<Button variant="outline" size="sm" onClick={markAllAsRead} className="gap-2">
              <CheckCheck className="w-4 h-4"/>
              Mark all read
            </Button>)}
        </div>
      </div>

      {undelivered > 0 && (<div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950/30">
          <p className="font-medium text-red-900 dark:text-red-300">
            {undelivered === 1
                ? '1 reminder could not be emailed to you'
                : `${undelivered} reminders could not be emailed to you`}
          </p>
          <p className="mt-1 text-sm text-red-800 dark:text-red-400">
            They are listed below and still shown here, so nothing is lost — but the email
            never arrived. If this keeps happening, the email provider needs looking at.
          </p>
        </div>)}

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex rounded-lg border dark:border-gray-700 bg-white dark:bg-gray-800">
          <button onClick={() => setFilter('all')} className={cn('px-3 py-1.5 text-sm rounded-l-lg transition-colors', filter === 'all' ? 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200')}>
            All
          </button>
          <button onClick={() => setFilter('unread')} className={cn('px-3 py-1.5 text-sm rounded-r-lg transition-colors', filter === 'unread' ? 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200')}>
            Unread ({unreadCount})
          </button>
        </div>

        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="px-3 py-1.5 text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:border-gray-600 dark:text-white">
          <option value="">All Types</option>
          {notificationTypes.map((type) => (<option key={type} value={type}>
              {notificationTypeLabels[type]}
            </option>))}
        </select>

        {selectedIds.size > 0 && (<Button variant="outline" size="sm" onClick={() => markAsRead(Array.from(selectedIds))} className="gap-2">
            <Check className="w-4 h-4"/>
            Mark selected read ({selectedIds.size})
          </Button>)}
      </div>

      {filteredNotifications.length > 0 ? (<div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 divide-y dark:divide-gray-700">
          {filteredNotifications.map((notification) => {
                const type = notification.notification_type as NotificationType;
                const Icon = iconForNotification(type);
                const color = notificationTypeColors[type] || '#6B7280';
                return (<div key={notification.id} className={cn('p-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors', !notification.is_read && 'bg-blue-50/50 dark:bg-blue-900/20')}>
                <div className="flex items-start gap-4">
                  <input type="checkbox" checked={selectedIds.has(notification.id)} onChange={() => toggleSelect(notification.id)} className="mt-1 w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"/>

                  <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 text-lg" style={{ backgroundColor: `${color}20` }}>
                    <Icon className="w-4 h-4" style={{ color }}/>
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        {notification.link ? (<Link href={notification.link} onClick={() => {
                            if (!notification.is_read) {
                                markAsRead([notification.id]);
                            }
                        }}>
                            <p className="font-medium text-gray-900 dark:text-white hover:text-blue-600">
                              {notification.title}
                            </p>
                          </Link>) : (<p className="font-medium text-gray-900 dark:text-white">{notification.title}</p>)}
                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                          {notification.message}
                        </p>
                        <div className="flex items-center gap-3 mt-2 flex-wrap">
                          <span className="text-xs text-gray-400 dark:text-gray-500">
                            {formatDate(notification.created_at ?? '')}
                          </span>
                          <span className="text-xs px-2 py-0.5 rounded-full" style={{
                        backgroundColor: `${color}20`,
                        color: color,
                    }}>
                            {notificationTypeLabels[type]}
                          </span>

                          {(() => {
                        const status = deliveryStatus(notification);
                        if (!status.needsAttention)
                            return null;
                        return (<span className={cn('text-xs px-2 py-0.5 rounded-full font-medium', status.state === 'failed'
                                ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
                                : 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300')} title={explainDeliveryError(status.error) ?? undefined}>
                                {deliveryLabel(status)}
                              </span>);
                    })()}
                        </div>

                        {(() => {
                        const status = deliveryStatus(notification);
                        if (status.state !== 'failed')
                            return null;
                        return (<p className="mt-2 text-xs text-red-700 dark:text-red-400">
                              This reminder was never emailed to you.{' '}
                              {explainDeliveryError(status.error)}
                            </p>);
                    })()}
                      </div>

                      <div className="flex items-center gap-2">
                        {!notification.is_read && (<button onClick={() => markAsRead([notification.id])} className="p-1.5 hover:bg-gray-200 dark:hover:bg-gray-600 rounded transition-colors" title="Mark as read">
                            <Check className="w-4 h-4 text-gray-500 dark:text-gray-400"/>
                          </button>)}
                        <button onClick={() => deleteNotification(notification.id)} className="p-1.5 hover:bg-red-100 dark:hover:bg-red-900/30 rounded transition-colors" title="Delete">
                          <Trash2 className="w-4 h-4 text-gray-400 dark:text-gray-500 hover:text-red-600"/>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>);
            })}
        </div>) : (<div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-12 text-center">
          <Bell className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-4"/>
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
            {filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
          </h3>
          <p className="text-gray-500 dark:text-gray-400 max-w-md mx-auto">
            {filter === 'unread'
                ? "You're all caught up! Check back later for new updates."
                : 'Notifications about your assignments and courses will appear here.'}
          </p>
        </div>)}
    </div>);
}
