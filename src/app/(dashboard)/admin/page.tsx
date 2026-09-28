'use client';
import { useState, useEffect, useCallback } from 'react';
import { isAdminEmailClient } from '@/lib/admin-client';
import { useAuth } from '@/contexts/AuthContext';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { UserPlus, AlertCircle, CheckCircle2, Users, MessageSquare, Bug, Lightbulb, ExternalLink, Loader2, ShieldAlert, Trash2, } from 'lucide-react';
interface FeedbackItem {
    id: string;
    page_url: string;
    category: string;
    message: string;
    screenshot_url: string | null;
    created_at: string | null;
    profiles: {
        full_name: string;
        email: string;
    } | null;
}
interface UserProfile {
    id: string;
    email: string | null;
    full_name: string | null;
    created_at: string | null;
    last_sign_in_at?: string | null;
    has_profile?: boolean;
}
export default function AdminPage() {
    const { user } = useAuth();
    const [activeTab, setActiveTab] = useState<'users' | 'feedback'>('users');
    const [email, setEmail] = useState('');
    const [fullName, setFullName] = useState('');
    const [isCreating, setIsCreating] = useState(false);
    const [createError, setCreateError] = useState('');
    const [createSuccess, setCreateSuccess] = useState('');
    const [setupLink, setSetupLink] = useState<string | null>(null);
    const [linkCopied, setLinkCopied] = useState(false);
    const [users, setUsers] = useState<UserProfile[]>([]);
    const [usersLoading, setUsersLoading] = useState(true);
    const [usersError, setUsersError] = useState('');
    const [usersTruncated, setUsersTruncated] = useState(false);
    const [feedback, setFeedback] = useState<FeedbackItem[]>([]);
    const [feedbackLoading, setFeedbackLoading] = useState(false);
    const [unreadFeedback, setUnreadFeedback] = useState(0);
    const fetchUsers = useCallback(async () => {
        try {
            const res = await fetch('/api/admin/users');
            const data = await res.json();
            if (res.ok && Array.isArray(data.users)) {
                setUsers(data.users);
                setUsersTruncated(Boolean(data.truncated));
            }
            else {
                setUsersError(data.error || 'Could not load the user list.');
            }
        }
        catch {
            setUsersError('Could not reach the server.');
        }
        finally {
            setUsersLoading(false);
        }
    }, []);
    const [deleting, setDeleting] = useState<UserProfile | null>(null);
    const [deleteTyped, setDeleteTyped] = useState('');
    const [deleteBusy, setDeleteBusy] = useState(false);
    const [deleteError, setDeleteError] = useState('');
    const confirmDelete = async () => {
        if (!deleting || deleteTyped !== 'DELETE')
            return;
        setDeleteBusy(true);
        setDeleteError('');
        try {
            const res = await fetch(`/api/admin/users/${deleting.id}`, {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ confirm: 'DELETE' }),
            });
            const data = await res.json();
            if (!res.ok) {
                setDeleteError(data.details?.length ? `${data.error} ${data.details.join('; ')}` : data.error);
                return;
            }
            setDeleting(null);
            setDeleteTyped('');
            await fetchUsers();
        }
        catch {
            setDeleteError('Could not reach the server. The account was not deleted.');
        }
        finally {
            setDeleteBusy(false);
        }
    };
    const fetchFeedback = useCallback(async () => {
        setFeedbackLoading(true);
        try {
            const res = await fetch('/api/admin/feedback');
            const data = await res.json();
            if (data.feedback) {
                setFeedback(data.feedback);
                setUnreadFeedback(data.unread ?? 0);
            }
        }
        catch (err) {
            console.error('Error fetching feedback:', err);
        }
        setFeedbackLoading(false);
    }, []);
    const isAdmin = isAdminEmailClient(user?.email);
    useEffect(() => {
        if (isAdmin)
            fetchUsers();
    }, [isAdmin, fetchUsers]);
    useEffect(() => {
        if (isAdmin && activeTab === 'feedback') {
            fetchFeedback();
        }
    }, [isAdmin, activeTab, fetchFeedback]);
    useEffect(() => {
        if (!isAdmin)
            return;
        fetch('/api/admin/feedback')
            .then(r => r.json())
            .then(d => setUnreadFeedback(d.unread ?? 0))
            .catch(() => { });
    }, [isAdmin]);
    const markFeedbackRead = useCallback(async () => {
        setUnreadFeedback(0);
        try {
            await fetch('/api/admin/feedback', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ markAllRead: true }),
            });
        }
        catch {
        }
    }, []);
    const handleCreateUser = async (e: React.FormEvent) => {
        e.preventDefault();
        setCreateError('');
        setCreateSuccess('');
        setSetupLink(null);
        setLinkCopied(false);
        setIsCreating(true);
        try {
            const res = await fetch('/api/admin/create-user', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, fullName }),
            });
            const data = await res.json();
            if (!res.ok) {
                setCreateError(data.error || 'Failed to create user');
                return;
            }
            setCreateSuccess(data.message || data.warning || `Account created for ${email}`);
            setSetupLink(data.setupLink ?? null);
            setEmail('');
            setFullName('');
            fetchUsers();
        }
        catch (err) {
            setCreateError('An unexpected error occurred');
        }
        finally {
            setIsCreating(false);
        }
    };
    const getCategoryIcon = (category: string) => {
        switch (category) {
            case 'bug': return <Bug className="w-4 h-4 text-red-500"/>;
            case 'suggestion': return <Lightbulb className="w-4 h-4 text-yellow-500"/>;
            default: return <MessageSquare className="w-4 h-4 text-blue-500"/>;
        }
    };
    const getCategoryBadge = (category: string) => {
        const styles: Record<string, string> = {
            bug: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
            suggestion: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
            feedback: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
        };
        return styles[category] || styles.feedback;
    };
    if (!isAdmin) {
        return (<div className="max-w-2xl mx-auto text-center py-20">
        <ShieldAlert className="w-16 h-16 text-red-500 mx-auto mb-4"/>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Access Denied</h1>
        <p className="text-gray-600 dark:text-gray-400">
          You don&apos;t have permission to access this page.
        </p>
      </div>);
    }
    return (<div className="max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Admin Panel</h1>

      <div className="flex gap-1 mb-6 bg-gray-100 dark:bg-gray-800 rounded-lg p-1 w-fit">
        <button onClick={() => setActiveTab('users')} className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'users'
            ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
            : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'}`}>
          <Users className="w-4 h-4"/>
          Users
        </button>
        <button onClick={() => {
            setActiveTab('feedback');
            if (unreadFeedback > 0)
                markFeedbackRead();
        }} className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${activeTab === 'feedback'
            ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm'
            : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'}`}>
          <MessageSquare className="w-4 h-4"/>
          Feedback

          {unreadFeedback > 0 ? (<span aria-label={`${unreadFeedback} unread`} className="ml-1 px-1.5 py-0.5 text-xs font-semibold bg-red-100 text-red-700
                         dark:bg-red-900/40 dark:text-red-300 rounded-full">
              {unreadFeedback}
            </span>) : feedback.length > 0 ? (<span className="ml-1 px-1.5 py-0.5 text-xs bg-gray-100 text-gray-600
                             dark:bg-gray-700 dark:text-gray-400 rounded-full">
              {feedback.length}
            </span>) : null}
        </button>
      </div>

      {activeTab === 'users' && (<div className="space-y-6">

          <div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-6">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <UserPlus className="w-5 h-5"/>
              Create Student Account
            </h2>

            {createError && (<div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5"/>
                <p className="text-sm text-red-700 dark:text-red-400">{createError}</p>
              </div>)}

            {createSuccess && (<div className="mb-4 p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5"/>
                  <p className="text-sm text-green-700 dark:text-green-400">{createSuccess}</p>
                </div>

                {setupLink && (<div className="mt-3 pl-6">
                    <div className="flex items-center gap-2">
                      <input readOnly value={setupLink} onFocus={(e) => e.currentTarget.select()} aria-label="Account setup link" className="flex-1 min-w-0 rounded border border-green-300 dark:border-green-800
                                   bg-white dark:bg-gray-900 px-2 py-1.5 font-mono text-xs
                                   text-gray-900 dark:text-white"/>
                      <Button type="button" variant="outline" onClick={async () => {
                        await navigator.clipboard.writeText(setupLink);
                        setLinkCopied(true);
                    }} className="flex-shrink-0 text-xs">
                        {linkCopied ? 'Copied' : 'Copy'}
                      </Button>
                    </div>
                    <p className="mt-2 text-xs text-green-700 dark:text-green-500">
                      Send this to the student. It is shown once — if you lose it, they can
                      use &quot;Forgot password&quot; on the login page.
                    </p>
                  </div>)}
              </div>)}

            <form onSubmit={handleCreateUser} className="flex flex-col sm:flex-row gap-3">
              <div className="flex-1">
                <Input label="Full Name" placeholder="Student Name" value={fullName} onChange={(e) => setFullName(e.target.value)} disabled={isCreating}/>
              </div>
              <div className="flex-1">
                <Input label="Email" type="email" placeholder="student@example.test" value={email} onChange={(e) => setEmail(e.target.value)} disabled={isCreating}/>
              </div>
              <div className="flex items-end">
                <Button type="submit" isLoading={isCreating} disabled={!email || !fullName}>
                  <UserPlus className="w-4 h-4 mr-1"/>
                  Create
                </Button>
              </div>
            </form>
            <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
              The student will receive a password reset email to set their own password.
            </p>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-6">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <Users className="w-5 h-5"/>
              Registered Users ({users.length})
            </h2>

            {usersError && (<div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5"/>
                <p className="text-sm text-red-700 dark:text-red-400">{usersError}</p>
              </div>)}

            {usersTruncated && (<p className="mb-3 text-xs text-gray-500 dark:text-gray-400">
                Showing the first 200 accounts.
              </p>)}

            {usersLoading ? (<div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-gray-400"/>
              </div>) : users.length === 0 ? (<p className="text-gray-500 dark:text-gray-400 text-center py-8">No users yet.</p>) : (<div className="divide-y dark:divide-gray-700">
                {users.map((u) => (<div key={u.id} className="py-3 flex items-center justify-between">
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white">
                        {u.full_name || 'No name'}
                        {u.has_profile === false && (<span title="No profiles row — the handle_new_user trigger did not fire for this account" className="ml-2 text-xs bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400 px-2 py-0.5 rounded-full">
                            No profile
                          </span>)}
                        {isAdminEmailClient(u.email) && (<span className="ml-2 text-xs bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400 px-2 py-0.5 rounded-full">
                            Admin
                          </span>)}
                      </p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">{u.email}</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <p className="text-xs text-gray-400">
                        {new Date(u.created_at ?? 0).toLocaleDateString()}
                      </p>

                      {u.id !== user?.id && (<button onClick={() => {
                            setDeleting(u);
                            setDeleteTyped('');
                            setDeleteError('');
                        }} aria-label={`Delete ${u.email}`} className="text-gray-400 hover:text-red-600 dark:hover:text-red-400">
                          <Trash2 className="w-4 h-4"/>
                        </button>)}
                    </div>
                  </div>))}
              </div>)}
          </div>
        </div>)}

      {deleting && (<div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div role="dialog" aria-modal="true" className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-md w-full p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 bg-red-100 dark:bg-red-900/30 rounded-full">
                <ShieldAlert className="w-6 h-6 text-red-600 dark:text-red-400"/>
              </div>
              <div className="min-w-0">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Delete this account?
                </h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 truncate">
                  {deleting.email}
                </p>
              </div>
            </div>

            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900 rounded-lg p-4 mb-5">
              <p className="text-sm text-red-900 dark:text-red-400">
                Their login, coursework, uploaded files and chat history are deleted
                permanently. There is no backup and no recovery period.
              </p>
            </div>

            <label htmlFor="admin-delete-confirm" className="block text-sm text-gray-700 dark:text-gray-300 mb-2">
              Type <strong className="font-mono">DELETE</strong> to confirm
            </label>
            <input id="admin-delete-confirm" type="text" value={deleteTyped} onChange={(e) => setDeleteTyped(e.target.value)} autoComplete="off" spellCheck={false} disabled={deleteBusy} className="w-full rounded-lg border border-gray-300 dark:border-gray-600
                         dark:bg-gray-900 px-3 py-2 font-mono text-sm
                         text-gray-900 dark:text-white
                         focus:outline-none focus:ring-2 focus:ring-red-500"/>

            {deleteError && (<p role="alert" className="mt-3 text-sm text-red-700 dark:text-red-400">
                {deleteError}
              </p>)}

            <div className="flex gap-3 mt-6">
              <Button onClick={() => setDeleting(null)} variant="outline" disabled={deleteBusy} className="flex-1">
                Cancel
              </Button>
              <Button onClick={confirmDelete} variant="danger" disabled={deleteTyped !== 'DELETE' || deleteBusy} className="flex-1 gap-2">
                {deleteBusy ? (<>
                    <Loader2 className="w-4 h-4 animate-spin"/>
                    Deleting…
                  </>) : (<>
                    <Trash2 className="w-4 h-4"/>
                    Delete account
                  </>)}
              </Button>
            </div>
          </div>
        </div>)}

      {activeTab === 'feedback' && (<div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Student Feedback
          </h2>

          {feedbackLoading ? (<div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-gray-400"/>
            </div>) : feedback.length === 0 ? (<p className="text-gray-500 dark:text-gray-400 text-center py-8">No feedback yet.</p>) : (<div className="space-y-4">
              {feedback.map((item) => (<div key={item.id} className="border dark:border-gray-700 rounded-lg p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      {getCategoryIcon(item.category)}
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${getCategoryBadge(item.category)}`}>
                        {item.category}
                      </span>
                      <span className="text-sm font-medium text-gray-900 dark:text-white">
                        {item.profiles?.full_name || 'Unknown'}
                      </span>
                      <span className="text-xs text-gray-400">
                        ({item.profiles?.email})
                      </span>
                    </div>
                    <span className="text-xs text-gray-400">
                      {new Date(item.created_at ?? 0).toLocaleString()}
                    </span>
                  </div>

                  <p className="text-gray-700 dark:text-gray-300 mb-2">{item.message}</p>

                  <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
                    <span className="flex items-center gap-1">
                      <ExternalLink className="w-3 h-3"/>
                      {item.page_url}
                    </span>
                  </div>

                  {item.screenshot_url && (<div className="mt-3">
                      <a href={item.screenshot_url} target="_blank" rel="noopener noreferrer" className="inline-block">
                        <img src={item.screenshot_url} alt="Screenshot" className="max-w-xs rounded-lg border dark:border-gray-700 hover:opacity-80 transition-opacity"/>
                      </a>
                    </div>)}
                </div>))}
            </div>)}
        </div>)}
    </div>);
}
