'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { newPasswordSchema, type NewPasswordInput } from '@/lib/validations/auth';
export default function UpdatePasswordPage() {
    const router = useRouter();
    const [formData, setFormData] = useState<NewPasswordInput>({
        password: '',
        confirmPassword: '',
    });
    const [errors, setErrors] = useState<Partial<NewPasswordInput>>({});
    const [generalError, setGeneralError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isSuccess, setIsSuccess] = useState(false);
    const [isValidSession, setIsValidSession] = useState<boolean | null>(null);
    useEffect(() => {
        const checkSession = async () => {
            const supabase = createClient();
            const { data: { session } } = await supabase.auth.getSession();
            setIsValidSession(!!session);
        };
        checkSession();
    }, []);
    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        if (errors[name as keyof NewPasswordInput]) {
            setErrors(prev => ({ ...prev, [name]: undefined }));
        }
        if (generalError)
            setGeneralError('');
    };
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrors({});
        setGeneralError('');
        const result = newPasswordSchema.safeParse(formData);
        if (!result.success) {
            const fieldErrors: Partial<NewPasswordInput> = {};
            result.error.errors.forEach(err => {
                const field = err.path[0] as keyof NewPasswordInput;
                fieldErrors[field] = err.message;
            });
            setErrors(fieldErrors);
            return;
        }
        setIsLoading(true);
        try {
            const supabase = createClient();
            const { error } = await supabase.auth.updateUser({
                password: formData.password,
            });
            if (error) {
                setGeneralError(error.message);
                return;
            }
            setIsSuccess(true);
            setTimeout(() => {
                router.push('/dashboard');
            }, 2000);
        }
        catch (err) {
            setGeneralError('An unexpected error occurred. Please try again.');
        }
        finally {
            setIsLoading(false);
        }
    };
    if (isValidSession === null) {
        return (<div className="w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-xl border p-8 text-center">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto"/>
          <p className="mt-4 text-gray-600">Verifying your session...</p>
        </div>
      </div>);
    }
    if (!isValidSession) {
        return (<div className="w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-xl border p-8 text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <AlertCircle className="w-8 h-8 text-red-600"/>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Invalid or expired link
          </h1>
          <p className="text-gray-600 mb-6">
            This password reset link is invalid or has expired.
            Please request a new one.
          </p>
          <Link href="/reset-password">
            <Button className="w-full">Request new link</Button>
          </Link>
        </div>
      </div>);
    }
    if (isSuccess) {
        return (<div className="w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-xl border p-8 text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 className="w-8 h-8 text-green-600"/>
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Password updated!
          </h1>
          <p className="text-gray-600 mb-6">
            Your password has been successfully updated.
            Redirecting you to the dashboard...
          </p>
          <Loader2 className="w-6 h-6 animate-spin text-blue-600 mx-auto"/>
        </div>
      </div>);
    }
    return (<div className="w-full max-w-md">
      <div className="bg-white rounded-2xl shadow-xl border p-8">

        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Set new password</h1>
          <p className="text-gray-600 mt-2">
            Enter your new password below.
          </p>
        </div>

        {generalError && (<div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5"/>
            <p className="text-sm text-red-700">{generalError}</p>
          </div>)}

        <form onSubmit={handleSubmit} className="space-y-5">
          <Input label="New password" name="password" type="password" placeholder="••••••••" value={formData.password} onChange={handleChange} error={errors.password} hint="At least 8 characters with uppercase, lowercase, and number" autoComplete="new-password" disabled={isLoading}/>

          <Input label="Confirm new password" name="confirmPassword" type="password" placeholder="••••••••" value={formData.confirmPassword} onChange={handleChange} error={errors.confirmPassword} autoComplete="new-password" disabled={isLoading}/>

          <Button type="submit" className="w-full" size="lg" isLoading={isLoading}>
            Update password
          </Button>
        </form>
      </div>
    </div>);
}
