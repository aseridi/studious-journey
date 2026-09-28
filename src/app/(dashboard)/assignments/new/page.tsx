'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { createClient } from '@/lib/supabase/client';
import { AssignmentForm } from '@/components/assignments/AssignmentForm';
import type { Course } from '@/types/database';
export default function NewAssignmentPage() {
    const { user } = useAuth();
    const searchParams = useSearchParams();
    const defaultCourseId = searchParams.get('course') || undefined;
    const [courses, setCourses] = useState<Course[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    useEffect(() => {
        const fetchCourses = async () => {
            if (!user)
                return;
            const supabase = createClient();
            const { data } = await supabase
                .from('courses')
                .select('*')
                .eq('user_id', user.id)
                .eq('is_active', true)
                .order('name');
            if (data) {
                setCourses(data);
            }
            setIsLoading(false);
        };
        fetchCourses();
    }, [user]);
    if (isLoading) {
        return (<div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600"/>
      </div>);
    }
    return (<div className="max-w-2xl mx-auto space-y-6">

      <div className="flex items-center gap-4">
        <Link href="/assignments" className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
          <ArrowLeft className="w-5 h-5 text-gray-600"/>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">New Assignment</h1>
          <p className="text-gray-600 mt-1">
            Create a new assignment to track your work
          </p>
        </div>
      </div>

      <div className="bg-white rounded-xl border p-6">
        {courses.length > 0 ? (<AssignmentForm courses={courses} defaultCourseId={defaultCourseId}/>) : (<div className="text-center py-8">
            <p className="text-gray-500 mb-4">
              You need to create a course before adding assignments.
            </p>
            <Link href="/courses/new" className="text-blue-600 hover:text-blue-700 font-medium">
              Create your first course →
            </Link>
          </div>)}
      </div>
    </div>);
}
