'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { createClient } from '@/lib/supabase/client';
import { AssignmentForm } from '@/components/assignments/AssignmentForm';
import type { Assignment, Course } from '@/types/database';
export default function EditAssignmentPage() {
    const { id } = useParams<{
        id: string;
    }>();
    const router = useRouter();
    const { user } = useAuth();
    const [assignment, setAssignment] = useState<Assignment | null>(null);
    const [courses, setCourses] = useState<Course[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    useEffect(() => {
        const fetchData = async () => {
            if (!user || !id)
                return;
            const assignmentId = Array.isArray(id) ? id[0] : id;
            const supabase = createClient();
            const { data: assignmentData, error: assignmentError } = await supabase
                .from('assignments')
                .select('*')
                .eq('id', assignmentId)
                .eq('user_id', user.id)
                .single();
            if (assignmentError || !assignmentData) {
                router.push('/assignments');
                return;
            }
            const { data: coursesData } = await supabase
                .from('courses')
                .select('*')
                .eq('user_id', user.id)
                .eq('is_active', true)
                .order('name');
            setAssignment(assignmentData);
            setCourses(coursesData || []);
            setIsLoading(false);
        };
        fetchData();
    }, [user, id, router]);
    if (isLoading) {
        return (<div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600"/>
      </div>);
    }
    if (!assignment) {
        return (<div className="text-center py-20">
        <h2 className="text-xl font-semibold text-gray-900">Assignment not found</h2>
        <Link href="/assignments" className="text-blue-600 hover:underline mt-2 block">
          Back to assignments
        </Link>
      </div>);
    }
    return (<div className="max-w-2xl mx-auto space-y-6">

      <div className="flex items-center gap-4">
        <Link href={`/assignments/${id}`} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
          <ArrowLeft className="w-5 h-5 text-gray-600"/>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Edit Assignment</h1>
          <p className="text-gray-600 mt-1">
            Update the details for {assignment.title}
          </p>
        </div>
      </div>

      <div className="bg-white rounded-xl border p-6">
        <AssignmentForm assignment={assignment} courses={courses} onCancel={() => router.push(`/assignments/${id}`)}/>
      </div>
    </div>);
}
