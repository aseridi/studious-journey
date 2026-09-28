'use client';
import { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertCircle } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { loginSchema, type LoginInput } from '@/lib/validations/auth';
function LoginForm() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const redirectTo = searchParams.get('redirect') || '/dashboard';
    const [formData, setFormData] = useState<LoginInput>({
        email: '',
        password: '',
    });
    const [errors, setErrors] = useState<Partial<LoginInput>>({});
    const [generalError, setGeneralError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isCheckingAuth, setIsCheckingAuth] = useState(true);
    useEffect(() => {
        const checkAuth = async () => {
            const supabase = createClient();
            const { data: { session } } = await supabase.auth.getSession();
            if (session) {
                window.location.href = redirectTo;
            }
            else {
                setIsCheckingAuth(false);
            }
        };
        checkAuth();
    }, [redirectTo]);
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        if (errors[name as keyof LoginInput]) {
            setErrors(prev => ({ ...prev, [name]: undefined }));
        }
        if (generalError)
            setGeneralError('');
    };
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrors({});
        setGeneralError('');
        const result = loginSchema.safeParse(formData);
        if (!result.success) {
            const fieldErrors: Partial<LoginInput> = {};
            result.error.errors.forEach(err => {
                const field = err.path[0] as keyof LoginInput;
                fieldErrors[field] = err.message;
            });
            setErrors(fieldErrors);
            return;
        }
        setIsLoading(true);
        try {
            const supabase = createClient();
            const { error } = await supabase.auth.signInWithPassword({
                email: formData.email,
                password: formData.password,
            });
            if (error) {
                if (error.message.includes('Invalid login credentials')) {
                    setGeneralError('Invalid email or password. Please try again.');
                }
                else if (error.message.includes('Email not confirmed')) {
                    setGeneralError('Please verify your email address before logging in.');
                }
                else {
                    setGeneralError(error.message);
                }
                setIsLoading(false);
                return;
            }
            window.location.href = redirectTo;
        }
        catch (err) {
            setGeneralError('An unexpected error occurred. Please try again.');
            setIsLoading(false);
        }
    };
    if (isCheckingAuth) {
        return (<div className="w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-xl border p-8">
          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold text-gray-900">Welcome back</h1>
            <p className="text-gray-600 mt-2">Loading...</p>
          </div>
          <div className="animate-pulse space-y-5">
            <div className="h-10 bg-gray-200 rounded"/>
            <div className="h-10 bg-gray-200 rounded"/>
            <div className="h-10 bg-gray-200 rounded"/>
          </div>
        </div>
      </div>);
    }
    return (<div className="w-full max-w-md">
      <div className="bg-white rounded-2xl shadow-xl border p-8">

        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Welcome back</h1>
          <p className="text-gray-600 mt-2">
            Sign in to continue your studies
          </p>
        </div>

        {generalError && (<div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5"/>
            <p className="text-sm text-red-700">{generalError}</p>
          </div>)}

        {searchParams.get('message') === 'check-email' && (<div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
            <p className="text-sm text-green-700">
              Check your email for a verification link to complete your registration.
            </p>
          </div>)}

        <form onSubmit={handleSubmit} className="space-y-5">
          <Input label="Email address" name="email" type="email" placeholder="you@example.com" value={formData.email} onChange={handleChange} error={errors.email} autoComplete="email" disabled={isLoading}/>

          <div>
            <Input label="Password" name="password" type="password" placeholder="••••••••" value={formData.password} onChange={handleChange} error={errors.password} autoComplete="current-password" disabled={isLoading}/>
            <div className="mt-2 text-right">
              <Link href="/reset-password" className="text-sm text-blue-600 hover:text-blue-700 font-medium">
                Forgot password?
              </Link>
            </div>
          </div>

          <Button type="submit" className="w-full" size="lg" isLoading={isLoading}>
            Sign in
          </Button>
        </form>

        <p className="mt-8 text-center text-sm text-gray-600">
          StudyBuddy is invite-only. Contact your instructor if you need an account.
        </p>
      </div>
    </div>);
}
function LoginFormFallback() {
    return (<div className="w-full max-w-md">
      <div className="bg-white rounded-2xl shadow-xl border p-8">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Welcome back</h1>
          <p className="text-gray-600 mt-2">
            Sign in to continue your studies
          </p>
        </div>
        <div className="animate-pulse space-y-5">
          <div className="h-10 bg-gray-200 rounded"/>
          <div className="h-10 bg-gray-200 rounded"/>
          <div className="h-10 bg-gray-200 rounded"/>
        </div>
      </div>
    </div>);
}
export default function LoginPage() {
    return (<Suspense fallback={<LoginFormFallback />}>
      <LoginForm />
    </Suspense>);
}
