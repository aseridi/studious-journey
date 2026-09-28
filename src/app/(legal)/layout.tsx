import Link from 'next/link';
import { BookOpen, ArrowLeft } from 'lucide-react';
import { LAST_UPDATED } from '@/lib/legal';
export default function LegalLayout({ children }: {
    children: React.ReactNode;
}) {
    return (<div className="min-h-screen bg-white">
      <header className="border-b bg-white/90 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="p-1.5 bg-blue-600 rounded-lg">
              <BookOpen className="w-5 h-5 text-white"/>
            </div>
            <span className="font-bold text-gray-900">StudyBuddy</span>
          </Link>
          <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-gray-600 hover:text-gray-900">
            <ArrowLeft className="w-4 h-4"/>
            Home
          </Link>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        {children}

        <hr className="my-12 border-gray-200"/>

        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-gray-500">
          <span>Last updated {LAST_UPDATED}</span>
          <Link href="/privacy" className="hover:text-gray-900">Privacy</Link>
          <Link href="/terms" className="hover:text-gray-900">Terms</Link>
        </div>
      </main>
    </div>);
}
