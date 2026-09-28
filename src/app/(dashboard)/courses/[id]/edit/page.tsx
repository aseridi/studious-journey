'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { createClient } from '@/lib/supabase/client';
import { CourseForm } from '@/components/courses/CourseForm';
import type { Course } from '@/types/database';
export default function EditCoursePage() {
    const { id } = useParams<{
        id: string;
    }>();
    const router = useRouter();
    const { user } = useAuth();
    const [course, setCourse] = useState<Course | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    useEffect(() => {
        const fetchCourse = async () => {
            if (!user || !id)
                return;
            const supabase = createClient();
            try {
                const { data, error } = await supabase
                    .from('courses')
                    .select('*')
                    .eq('id', id)
                    .eq('user_id', user.id)
                    .single();
                if (error)
                    throw error;
                setCourse(data);
            }
            catch (error) {
                console.error('Error fetching course:', error);
                router.push('/courses');
            }
            finally {
                setIsLoading(false);
            }
        };
        fetchCourse();
    }, [user, id, router]);
    if (isLoading) {
        return (<div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600"/>
      </div>);
    }
    if (!course) {
        return (<div className="text-center py-20">
        <h2 className="text-xl font-semibold text-gray-900">Course not found</h2>
        <Link href="/courses" className="text-blue-600 hover:underline mt-2 block">
          Back to courses
        </Link>
      </div>);
    }
    return (<div className="max-w-2xl mx-auto space-y-6">

      <div className="flex items-center gap-4">
        <Link href={`/courses/${id}`} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
          <ArrowLeft className="w-5 h-5 text-gray-600"/>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Edit Course</h1>
          <p className="text-gray-600 mt-1">
            Update the details for {course.name}
          </p>
        </div>
      </div>

      <div className="bg-white rounded-xl border p-6">
        <CourseForm course={course} onCancel={() => router.push(`/courses/${id}`)}/>
      </div>
    </div>);
}
