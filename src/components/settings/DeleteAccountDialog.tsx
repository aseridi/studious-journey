'use client';
import { useState } from 'react';
import { AlertCircle, Loader2, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
const CONFIRMATION = 'DELETE';
interface DeleteAccountDialogProps {
    email: string;
    onDeleted: () => void;
}
export function DeleteAccountDialog({ email, onDeleted }: DeleteAccountDialogProps) {
    const [open, setOpen] = useState(false);
    const [typed, setTyped] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const armed = typed === CONFIRMATION;
    const close = () => {
        if (busy)
            return;
        setOpen(false);
        setTyped('');
        setError(null);
    };
    const deleteAccount = async () => {
        if (!armed)
            return;
        setBusy(true);
        setError(null);
        try {
            const res = await fetch('/api/user/account', {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ confirm: CONFIRMATION }),
            });
            const data = await res.json();
            if (!res.ok) {
                setError(data.details?.length
                    ? `${data.error} ${data.details.join('; ')}`
                    : data.error || 'Your account was not deleted. Nothing was changed.');
                return;
            }
            onDeleted();
        }
        catch {
            setError('Could not reach the server. Your account was not deleted.');
        }
        finally {
            setBusy(false);
        }
    };
    return (<>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <h3 className="font-medium text-gray-900 dark:text-white">Delete Account</h3>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            Permanently delete your account and everything in it. This cannot be undone.
          </p>
        </div>
        <Button onClick={() => setOpen(true)} variant="danger" className="ml-4 gap-2 flex-shrink-0">
          <Trash2 className="w-4 h-4"/>
          Delete Account
        </Button>
      </div>

      {open && (<div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div role="dialog" aria-modal="true" aria-labelledby="delete-account-title" className="bg-white dark:bg-gray-800 rounded-xl shadow-xl max-w-md w-full p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 bg-red-100 dark:bg-red-900/30 rounded-full">
                <AlertCircle className="w-6 h-6 text-red-600 dark:text-red-400"/>
              </div>
              <div className="min-w-0">
                <h3 id="delete-account-title" className="text-lg font-semibold text-gray-900 dark:text-white">
                  Delete your account?
                </h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 truncate">{email}</p>
              </div>
            </div>

            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900 rounded-lg p-4 mb-5">
              <p className="text-sm text-red-900 dark:text-red-400 font-medium mb-2">
                Everything below is deleted permanently:
              </p>
              <ul className="text-sm text-red-800 dark:text-red-500 space-y-1 ml-4 list-disc">
                <li>Your login and profile</li>
                <li>All courses, assignments and calendar events</li>
                <li>All uploaded materials and submitted work</li>
                <li>All chat history and notifications</li>
              </ul>
              <p className="text-sm text-red-900 dark:text-red-400 mt-3">
                There is no backup and no recovery period.
              </p>
            </div>

            <label htmlFor="delete-confirm" className="block text-sm text-gray-700 dark:text-gray-300 mb-2">
              Type <strong className="font-mono">{CONFIRMATION}</strong> to confirm
            </label>
            <input id="delete-confirm" type="text" value={typed} onChange={e => setTyped(e.target.value)} autoComplete="off" spellCheck={false} disabled={busy} className="w-full rounded-lg border border-gray-300 dark:border-gray-600
                         dark:bg-gray-900 px-3 py-2 font-mono text-sm
                         text-gray-900 dark:text-white
                         focus:outline-none focus:ring-2 focus:ring-red-500"/>

            {error && (<p role="alert" className="mt-3 text-sm text-red-700 dark:text-red-400">
                {error}
              </p>)}

            <div className="flex gap-3 mt-6">
              <Button onClick={close} variant="outline" disabled={busy} className="flex-1">
                Cancel
              </Button>
              <Button onClick={deleteAccount} variant="danger" disabled={!armed || busy} className="flex-1 gap-2">
                {busy ? (<>
                    <Loader2 className="w-4 h-4 animate-spin"/>
                    Deleting…
                  </>) : (<>
                    <Trash2 className="w-4 h-4"/>
                    Delete my account
                  </>)}
              </Button>
            </div>
          </div>
        </div>)}
    </>);
}
