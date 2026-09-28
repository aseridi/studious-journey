'use client';
import { useState, useRef, useCallback } from 'react';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { MessageSquarePlus, X, Bug, MessageSquare, Lightbulb, Camera, RefreshCw, Loader2, CheckCircle2, Send, } from 'lucide-react';
import html2canvas from 'html2canvas';
type Category = 'bug' | 'feedback' | 'suggestion';
const categories: {
    value: Category;
    label: string;
    icon: React.ReactNode;
    color: string;
}[] = [
    { value: 'bug', label: 'Bug', icon: <Bug className="w-4 h-4"/>, color: 'border-red-300 bg-red-50 text-red-700 dark:border-red-700 dark:bg-red-900/20 dark:text-red-400' },
    { value: 'feedback', label: 'Feedback', icon: <MessageSquare className="w-4 h-4"/>, color: 'border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-700 dark:bg-blue-900/20 dark:text-blue-400' },
    { value: 'suggestion', label: 'Idea', icon: <Lightbulb className="w-4 h-4"/>, color: 'border-yellow-300 bg-yellow-50 text-yellow-700 dark:border-yellow-700 dark:bg-yellow-900/20 dark:text-yellow-400' },
];
export function FeedbackWidget() {
    const pathname = usePathname();
    const { user } = useAuth();
    const [isOpen, setIsOpen] = useState(false);
    const [category, setCategory] = useState<Category>('feedback');
    const [message, setMessage] = useState('');
    const [screenshot, setScreenshot] = useState<string | null>(null);
    const [isCapturing, setIsCapturing] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);
    const [error, setError] = useState('');
    const captureScreenshot = useCallback(async () => {
        setIsCapturing(true);
        try {
            const widget = document.getElementById('feedback-widget');
            if (widget)
                widget.style.display = 'none';
            const canvas = await html2canvas(document.body, {
                scale: 0.5,
                logging: false,
                useCORS: true,
                allowTaint: true,
            });
            if (widget)
                widget.style.display = '';
            const dataUrl = canvas.toDataURL('image/png', 0.7);
            setScreenshot(dataUrl);
        }
        catch (err) {
            console.error('Screenshot capture failed:', err);
        }
        setIsCapturing(false);
    }, []);
    const handleOpen = async () => {
        setIsOpen(true);
        setIsSuccess(false);
        setError('');
        setMessage('');
        setCategory('feedback');
        await captureScreenshot();
    };
    const handleClose = () => {
        setIsOpen(false);
        setScreenshot(null);
        setMessage('');
        setError('');
        setIsSuccess(false);
    };
    const handleSubmit = async () => {
        if (!message.trim()) {
            setError('Please enter a message');
            return;
        }
        setIsSubmitting(true);
        setError('');
        try {
            const res = await fetch('/api/feedback', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    message: message.trim(),
                    pageUrl: pathname,
                    category,
                    screenshot,
                }),
            });
            if (!res.ok) {
                const data = await res.json();
                setError(data.error || 'Failed to submit feedback');
                return;
            }
            setIsSuccess(true);
            setTimeout(() => {
                handleClose();
            }, 1500);
        }
        catch (err) {
            setError('Something went wrong. Please try again.');
        }
        finally {
            setIsSubmitting(false);
        }
    };
    if (!user)
        return null;
    return (<div id="feedback-widget" className="fixed bottom-6 right-6 z-50">

      {isOpen && (<>

          <div className="fixed inset-0 bg-black/20 z-40" onClick={handleClose}/>

          <div className="absolute bottom-14 right-0 w-80 bg-white dark:bg-gray-800 rounded-xl shadow-2xl border dark:border-gray-700 z-50 overflow-hidden">
            {isSuccess ? (<div className="p-6 text-center">
                <CheckCircle2 className="w-10 h-10 text-green-500 mx-auto mb-2"/>
                <p className="font-medium text-gray-900 dark:text-white">Thanks for your feedback!</p>
              </div>) : (<>

                <div className="flex items-center justify-between px-4 py-3 border-b dark:border-gray-700">
                  <h3 className="font-semibold text-gray-900 dark:text-white text-sm">
                    Send Feedback
                  </h3>
                  <button onClick={handleClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
                    <X className="w-4 h-4"/>
                  </button>
                </div>

                <div className="p-4 space-y-3">

                  <div className="flex gap-2">
                    {categories.map((cat) => (<button key={cat.value} onClick={() => setCategory(cat.value)} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${category === cat.value
                        ? cat.color
                        : 'border-gray-200 dark:border-gray-600 text-gray-500 dark:text-gray-400 hover:border-gray-300'}`}>
                        {cat.icon}
                        {cat.label}
                      </button>))}
                  </div>

                  <div className="text-xs text-gray-400 dark:text-gray-500 bg-gray-50 dark:bg-gray-900 rounded px-2 py-1">
                    Page: {pathname}
                  </div>

                  <textarea value={message} onChange={(e) => {
                    setMessage(e.target.value);
                    if (error)
                        setError('');
                }} placeholder="Describe the issue or share your idea..." className="w-full h-24 px-3 py-2 text-sm border dark:border-gray-600 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" autoFocus/>

                  {isCapturing ? (<div className="flex items-center gap-2 text-xs text-gray-400">
                      <Loader2 className="w-3 h-3 animate-spin"/>
                      Capturing screenshot...
                    </div>) : screenshot ? (<div className="relative">
                      <img src={screenshot} alt="Screenshot" className="w-full h-20 object-cover rounded border dark:border-gray-600"/>
                      <button onClick={captureScreenshot} className="absolute top-1 right-1 p-1 bg-white/80 dark:bg-gray-800/80 rounded hover:bg-white dark:hover:bg-gray-800" title="Retake screenshot">
                        <RefreshCw className="w-3 h-3 text-gray-600 dark:text-gray-400"/>
                      </button>
                    </div>) : (<button onClick={captureScreenshot} className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">
                      <Camera className="w-3 h-3"/>
                      Capture screenshot
                    </button>)}

                  {error && (<p className="text-xs text-red-600 dark:text-red-400">{error}</p>)}

                  <button onClick={handleSubmit} disabled={isSubmitting || !message.trim()} className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
                    {isSubmitting ? (<Loader2 className="w-4 h-4 animate-spin"/>) : (<Send className="w-4 h-4"/>)}
                    {isSubmitting ? 'Sending...' : 'Send Feedback'}
                  </button>
                </div>
              </>)}
          </div>
        </>)}

      <button onClick={isOpen ? handleClose : handleOpen} className={`w-12 h-12 rounded-full shadow-lg flex items-center justify-center transition-all hover:scale-105 ${isOpen
            ? 'bg-gray-600 hover:bg-gray-700'
            : 'bg-blue-600 hover:bg-blue-700'}`} title="Send feedback">
        {isOpen ? (<X className="w-5 h-5 text-white"/>) : (<MessageSquarePlus className="w-5 h-5 text-white"/>)}
      </button>
    </div>);
}
