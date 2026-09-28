import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { AuthProvider } from '@/contexts/AuthContext';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { QueryProvider } from '@/providers/QueryProvider';
import { ToastProvider } from '@/components/ui/Toast';
import { siteUrl, isIndexable } from '@/lib/site';
import './globals.css';
const inter = Inter({ subsets: ['latin'] });
export const metadata: Metadata = {
    metadataBase: new URL(siteUrl()),
    title: {
        default: 'StudyBuddy — your courses, deadlines and coursework in one place',
        template: '%s · StudyBuddy',
    },
    description: 'StudyBuddy reads your syllabus, builds your calendar, reminds you before ' +
        'work is due, and answers questions with your own course materials in context.',
    applicationName: 'StudyBuddy',
    authors: [{ name: 'StudyBuddy contributors' }],
    keywords: ['study planner', 'syllabus parser', 'assignment tracker', 'AI tutor', 'student'],
    openGraph: {
        type: 'website',
        siteName: 'StudyBuddy',
        url: siteUrl(),
        title: 'StudyBuddy — your courses, deadlines and coursework in one place',
        description: 'Upload a syllabus and get a calendar, reminders that stop once you have ' +
            'done the work, and a tutor that has read your materials.',
    },
    twitter: {
        card: 'summary_large_image',
        title: 'StudyBuddy',
        description: 'Upload a syllabus and get a calendar, reminders that stop once you have ' +
            'done the work, and a tutor that has read your materials.',
    },
    robots: isIndexable()
        ? { index: true, follow: true }
        : { index: false, follow: false, nocache: true },
    alternates: { canonical: '/' },
};
export default function RootLayout({ children, }: {
    children: React.ReactNode;
}) {
    return (<html lang="en">
      <body className={inter.className}>
        <ThemeProvider>
          <QueryProvider>
            <AuthProvider>
              <ToastProvider>
                {children}
              </ToastProvider>
            </AuthProvider>
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>);
}
