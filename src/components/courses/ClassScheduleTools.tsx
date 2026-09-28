'use client';
import { useCallback, useState } from 'react';
import { AlertCircle, Clock, Loader2, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
interface PreviewRow {
    id: string;
    title: string | null;
    from: string | null;
    to: string;
}
interface ClassScheduleToolsProps {
    courseId: string;
    courseName: string;
    onChanged?: () => void;
}
type Action = 'shift' | 'setTime' | 'delete';
export function ClassScheduleTools({ courseId, courseName, onChanged }: ClassScheduleToolsProps) {
    const [action, setAction] = useState<Action>('setTime');
    const [startTime, setStartTime] = useState('13:10');
    const [endTime, setEndTime] = useState('14:30');
    const [minutes, setMinutes] = useState('720');
    const [preview, setPreview] = useState<{
        matched: number;
        events: PreviewRow[];
    } | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [done, setDone] = useState<string | null>(null);
    const call = useCallback(async (isPreview: boolean) => {
        setBusy(true);
        setError(null);
        if (!isPreview)
            setDone(null);
        try {
            const res = await fetch('/api/calendar/bulk', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    courseId,
                    eventType: 'class',
                    action,
                    preview: isPreview,
                    ...(action === 'shift' ? { minutes: Number(minutes) } : {}),
                    ...(action === 'setTime' ? { startTime, endTime: endTime || undefined } : {}),
                }),
            });
            const data = await res.json();
            if (!res.ok) {
                setError(data.error || 'That did not work.');
                return;
            }
            if (isPreview) {
                setPreview({ matched: data.matched, events: data.events ?? [] });
            }
            else {
                setPreview(null);
                setDone(action === 'delete'
                    ? `Deleted ${data.changed} class ${data.changed === 1 ? 'event' : 'events'}.`
                    : `Updated ${data.changed} of ${data.matched}.` +
                        (data.errors?.length ? ` ${data.errors.length} failed.` : ''));
                onChanged?.();
            }
        }
        catch {
            setError('Could not reach the server.');
        }
        finally {
            setBusy(false);
        }
    }, [action, courseId, endTime, minutes, onChanged, startTime]);
    const fmt = (iso: string | null) => iso
        ? new Date(iso).toLocaleString(undefined, {
            weekday: 'short', month: 'short', day: 'numeric',
            hour: 'numeric', minute: '2-digit',
        })
        : '—';
    return (<div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-6">
      <h2 className="font-semibold text-gray-900 dark:text-white flex items-center gap-2">
        <Clock className="w-5 h-5"/>
        Class schedule
      </h2>
      <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 mb-4">
        Change every class event for {courseName} at once. Assignments, materials and
        submitted work are not affected.
      </p>

      <div className="flex flex-wrap items-end gap-3">
        <label className="text-sm">
          <span className="block text-gray-600 dark:text-gray-400 mb-1">Action</span>
          <select value={action} onChange={e => {
            setAction(e.target.value as Action);
            setPreview(null);
            setDone(null);
        }} className="rounded-lg border border-gray-300 dark:border-gray-600 dark:bg-gray-900
                       px-3 py-2 text-sm dark:text-white">
            <option value="setTime">Set the time</option>
            <option value="shift">Shift by</option>
            <option value="delete">Delete them all</option>
          </select>
        </label>

        {action === 'setTime' && (<>
            <label className="text-sm">
              <span className="block text-gray-600 dark:text-gray-400 mb-1">Starts</span>
              <input type="time" value={startTime} onChange={e => setStartTime(e.target.value)} className="rounded-lg border border-gray-300 dark:border-gray-600 dark:bg-gray-900
                           px-3 py-2 text-sm dark:text-white"/>
            </label>
            <label className="text-sm">
              <span className="block text-gray-600 dark:text-gray-400 mb-1">Ends (optional)</span>
              <input type="time" value={endTime} onChange={e => setEndTime(e.target.value)} className="rounded-lg border border-gray-300 dark:border-gray-600 dark:bg-gray-900
                           px-3 py-2 text-sm dark:text-white"/>
            </label>
          </>)}

        {action === 'shift' && (<label className="text-sm">
            <span className="block text-gray-600 dark:text-gray-400 mb-1">Minutes</span>
            <input type="number" value={minutes} onChange={e => setMinutes(e.target.value)} className="w-28 rounded-lg border border-gray-300 dark:border-gray-600 dark:bg-gray-900
                         px-3 py-2 text-sm dark:text-white"/>
            <span className="block text-xs text-gray-400 mt-1">720 = 12 hours. Negative moves earlier.</span>
          </label>)}

        <Button variant="outline" onClick={() => call(true)} disabled={busy}>
          {busy && !preview ? <Loader2 className="w-4 h-4 animate-spin"/> : 'Preview'}
        </Button>
      </div>

      {error && (<p role="alert" className="mt-3 text-sm text-red-700 dark:text-red-400">
          {error}
        </p>)}

      {done && (<p className="mt-3 text-sm text-green-700 dark:text-green-400">{done}</p>)}

      {preview && (<div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/30 p-4">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5"/>
            <div className="min-w-0 flex-1">
              <p className="font-medium text-amber-900 dark:text-amber-300">
                {preview.matched === 0
                ? 'No class events found for this course.'
                : action === 'delete'
                    ? `This will delete ${preview.matched} class ${preview.matched === 1 ? 'event' : 'events'}.`
                    : `This will change ${preview.matched} class ${preview.matched === 1 ? 'event' : 'events'}.`}
              </p>

              {preview.events.length > 0 && action !== 'delete' && (<ul className="mt-2 space-y-1 text-sm text-amber-900 dark:text-amber-300 max-h-48 overflow-y-auto">
                  {preview.events.slice(0, 8).map(e => (<li key={e.id} className="font-mono text-xs">
                      {fmt(e.from)} → {fmt(e.to)}
                    </li>))}
                  {preview.events.length > 8 && (<li className="text-xs opacity-70">
                      …and {preview.events.length - 8} more
                    </li>)}
                </ul>)}

              {preview.matched > 0 && (<div className="flex gap-2 mt-4">
                  <Button variant="outline" onClick={() => setPreview(null)} disabled={busy}>
                    Cancel
                  </Button>
                  <Button variant={action === 'delete' ? 'danger' : 'primary'} onClick={() => call(false)} disabled={busy} className="gap-2">
                    {busy ? (<Loader2 className="w-4 h-4 animate-spin"/>) : action === 'delete' ? (<Trash2 className="w-4 h-4"/>) : null}
                    {action === 'delete' ? 'Delete them' : 'Apply'}
                  </Button>
                </div>)}
            </div>
          </div>
        </div>)}
    </div>);
}
