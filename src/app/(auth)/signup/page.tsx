'use client';
import Link from 'next/link';
import { Lock } from 'lucide-react';
import { Button } from '@/components/ui/Button';
export default function SignupPage() {
    return (<div className="w-full max-w-md">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl border dark:border-gray-700 p-8 text-center">
        <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mx-auto mb-6">
          <Lock className="w-8 h-8 text-blue-600 dark:text-blue-400"/>
        </div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
          Registration Closed
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mb-6">
          StudyBuddy is currently invite-only. If you&apos;ve been given access,
          check your email for a login link. Otherwise, contact your instructor
          to request an account.
        </p>
        <Link href="/login">
          <Button className="w-full" size="lg">
            Go to Login
          </Button>
        </Link>
      </div>
    </div>);
}
