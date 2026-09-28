'use client';
import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, AlertCircle, CheckCircle2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { resetPasswordSchema, type ResetPasswordInput } from '@/lib/validations/auth';
export default function ResetPasswordPage() {
    const [email, setEmail] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        const result = resetPasswordSchema.safeParse({ email });
        if (!result.success) {
            setError(result.error.errors[0].message);
            return;
        }
        setIsLoading(true);
        try {
            const supabase = createClient();
            const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
                redirectTo: `${window.location.origin}/auth/callback?type=recovery`,
            });
            if (resetError) {
                setError(resetError.message);
                return;
            }
            setIsSuccess(true);
        }
        catch (err) {
            setError('An unexpected error occurred. Please try again.');
        }
        finally {
            setIsLoading(false);
        }
    };
    if (isSuccess) {
        return (<div className="w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-xl border p-8 text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 className="w-8 h-8 text-green-600"/>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Check your email
          </h1>
          <p className="text-gray-600 mb-6">
            We&apos;ve sent a password reset link to{' '}
            <span className="font-medium text-gray-900">{email}</span>.
            Click the link to reset your password.
          </p>
          <div className="space-y-3">
            <Button variant="outline" className="w-full" onClick={() => window.open('https://mail.google.com', '_blank')}>
              Open Gmail
            </Button>
            <Link href="/login">
              <Button variant="ghost" className="w-full">
                Back to login
              </Button>
            </Link>
          </div>
          <p className="mt-6 text-sm text-gray-500">
            Didn&apos;t receive the email? Check your spam folder or{' '}
            <button onClick={() => {
                setIsSuccess(false);
                setEmail('');
            }} className="text-blue-600 hover:text-blue-700 font-medium">
              try again
            </button>
          </p>
        </div>
      </div>);
    }
    return (<div className="w-full max-w-md">
      <div className="bg-white rounded-2xl shadow-xl border p-8">

        <Link href="/login" className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 mb-6">
          <ArrowLeft className="w-4 h-4"/>
          Back to login
        </Link>

        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Reset your password</h1>
          <p className="text-gray-600 mt-2">
            Enter your email address and we&apos;ll send you a link to reset your password.
          </p>
        </div>

        {error && (<div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5"/>
            <p className="text-sm text-red-700">{error}</p>
          </div>)}

        <form onSubmit={handleSubmit} className="space-y-5">
          <Input label="Email address" name="email" type="email" placeholder="you@example.com" value={email} onChange={(e) => {
            setEmail(e.target.value);
            if (error)
                setError('');
        }} autoComplete="email" disabled={isLoading}/>

          <Button type="submit" className="w-full" size="lg" isLoading={isLoading}>
            Send reset link
          </Button>
        </form>
      </div>
    </div>);
}
