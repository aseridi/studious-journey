'use client';
import { useCallback, useRef, useState } from 'react';
import { FileText, Upload, X, AlertTriangle, CheckCircle2, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
interface AttachedBrief {
    id: string;
    title: string;
    hasText: boolean;
    characters?: number;
    parseError?: string | null;
}
interface AssignmentBriefProps {
    assignmentId: string;
    brief: AttachedBrief | null;
    onChange?: (brief: AttachedBrief | null) => void;
}
const ACCEPTED = '.pdf,.docx,.txt,.md';
const MAX_MB = 20;
export function AssignmentBrief({ assignmentId, brief, onChange }: AssignmentBriefProps) {
    const inputRef = useRef<HTMLInputElement>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [dragging, setDragging] = useState(false);
    const upload = useCallback(async (file: File) => {
        setError(null);
        if (file.size > MAX_MB * 1024 * 1024) {
            setError(`That file is ${(file.size / 1024 / 1024).toFixed(1)}MB — the limit is ${MAX_MB}MB.`);
            return;
        }
        setBusy(true);
        try {
            const form = new FormData();
            form.append('file', file);
            const res = await fetch(`/api/assignments/${assignmentId}/attachment`, {
                method: 'POST',
                body: form,
            });
            const data = await res.json();
            if (!res.ok) {
                setError(data.error || 'Upload failed. Try again.');
                return;
            }
            onChange?.({
                id: data.attached.id,
                title: data.attached.title,
                hasText: data.has_text,
                characters: data.characters,
                parseError: data.parse_error,
            });
        }
        catch {
            setError('Could not reach the server. Check your connection and try again.');
        }
        finally {
            setBusy(false);
        }
    }, [assignmentId, onChange]);
    const detach = useCallback(async () => {
        setBusy(true);
        setError(null);
        try {
            const res = await fetch(`/api/assignments/${assignmentId}/attachment`, { method: 'DELETE' });
            if (!res.ok) {
                setError('Could not remove the document.');
                return;
            }
            onChange?.(null);
        }
        catch {
            setError('Could not reach the server.');
        }
        finally {
            setBusy(false);
        }
    }, [assignmentId, onChange]);
    return (<div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-6">
      <div className="flex items-start justify-between gap-4 mb-1">
        <h2 className="font-semibold text-gray-900 dark:text-white">Assignment document</h2>
        {brief && !busy && (<button onClick={detach} className="text-sm text-gray-500 hover:text-red-600 dark:text-gray-400
                       dark:hover:text-red-400 flex items-center gap-1">
            <X className="w-4 h-4"/>
            Remove
          </button>)}
      </div>

      <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
        Attach the brief your professor gave you. The AI checks your submitted work against
        it — without one it only sees this assignment&apos;s title.
      </p>

      {error && (<div role="alert" className="mb-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50
                     p-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40
                     dark:text-red-300">
          <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0"/>
          <span>{error}</span>
        </div>)}

      {brief ? (<div className={cn('flex items-start gap-3 rounded-lg border p-4', brief.hasText
                ? 'border-green-200 bg-green-50 dark:border-green-900 dark:bg-green-950/30'
                : 'border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/30')}>
          <FileText className={cn('w-5 h-5 mt-0.5 flex-shrink-0', brief.hasText ? 'text-green-600 dark:text-green-400' : 'text-amber-600 dark:text-amber-400')}/>
          <div className="min-w-0">
            <p className="font-medium text-gray-900 dark:text-white truncate">{brief.title}</p>

            {brief.hasText ? (<p className="mt-1 flex items-center gap-1.5 text-sm text-green-800 dark:text-green-300">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0"/>
                Readable
                {brief.characters ? ` — ${brief.characters.toLocaleString()} characters` : ''}.
                Your work will be checked against this.
              </p>) : (<p className="mt-1 text-sm text-amber-800 dark:text-amber-300">
                No text could be read from this file
                {brief.parseError ? ` (${brief.parseError})` : ''}. It is attached, but the AI
                cannot use it — a scanned PDF needs to be a text PDF, or paste the text into
                the description instead.
              </p>)}
          </div>
        </div>) : (<div onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
            }} onDragLeave={() => setDragging(false)} onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                const file = e.dataTransfer.files?.[0];
                if (file)
                    upload(file);
            }} className={cn('rounded-lg border-2 border-dashed p-8 text-center transition-colors', dragging
                ? 'border-blue-400 bg-blue-50 dark:bg-blue-950/30'
                : 'border-gray-300 dark:border-gray-600')}>
          {busy ? (<div className="flex flex-col items-center gap-2 text-gray-600 dark:text-gray-300">
              <Loader2 className="w-6 h-6 animate-spin"/>
              <span className="text-sm">Reading the document…</span>
            </div>) : (<>
              <Upload className="w-8 h-8 mx-auto mb-3 text-gray-400"/>
              <button onClick={() => inputRef.current?.click()} className="text-blue-600 dark:text-blue-400 font-medium hover:underline">
                Choose a file
              </button>
              <span className="text-gray-500 dark:text-gray-400"> or drag it here</span>
              <p className="mt-2 text-xs text-gray-400 dark:text-gray-500">
                PDF, Word, or text — up to {MAX_MB}MB
              </p>
            </>)}

          <input ref={inputRef} type="file" accept={ACCEPTED} className="hidden" onChange={(e) => {
                const file = e.target.files?.[0];
                if (file)
                    upload(file);
                e.target.value = '';
            }}/>
        </div>)}
    </div>);
}
