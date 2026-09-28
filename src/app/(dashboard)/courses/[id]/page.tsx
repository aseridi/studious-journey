'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Edit, Trash2, Calendar, Clock, User, BookOpen, FileText, Plus, Loader2, MoreVertical, Archive } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { createClient } from '@/lib/supabase/client';
import { ConfirmModal } from '@/components/ui/Modal';
import { cn } from '@/lib/utils';
import type { Course, Assignment, Material } from '@/types/database';
import { ClassScheduleTools } from '@/components/courses/ClassScheduleTools';
interface CourseWithRelations extends Course {
    assignments: Assignment[];
    materials: Material[];
}
export default function CourseDetailPage() {
    const { id } = useParams<{
        id: string;
    }>();
    const router = useRouter();
    const { user } = useAuth();
    const [course, setCourse] = useState<CourseWithRelations | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [showMenu, setShowMenu] = useState(false);
    useEffect(() => {
        const fetchCourse = async () => {
            if (!user || !id)
                return;
            const supabase = createClient();
            try {
                const { data: courseData, error: courseError } = await supabase
                    .from('courses')
                    .select('*')
                    .eq('id', id)
                    .eq('user_id', user.id)
                    .single();
                if (courseError)
                    throw courseError;
                const { data: assignments, error: assignmentsError } = await supabase
                    .from('assignments')
                    .select('*')
                    .eq('course_id', id)
                    .order('due_date', { ascending: true });
                if (assignmentsError)
                    throw assignmentsError;
                const { data: materials, error: materialsError } = await supabase
                    .from('materials')
                    .select('*')
                    .eq('course_id', id)
                    .order('created_at', { ascending: false });
                if (materialsError)
                    throw materialsError;
                setCourse({
                    ...courseData,
                    assignments: assignments || [],
                    materials: materials || [],
                });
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
    const handleDelete = async () => {
        if (!course)
            return;
        setIsDeleting(true);
        try {
            const response = await fetch(`/api/courses/${course.id}?permanent=true`, {
                method: 'DELETE',
            });
            if (response.ok) {
                router.push('/courses');
            }
        }
        catch (error) {
            console.error('Error deleting course:', error);
        }
        finally {
            setIsDeleting(false);
        }
    };
    const handleArchive = async () => {
        if (!course)
            return;
        const supabase = createClient();
        try {
            await supabase
                .from('courses')
                .update({ is_active: false })
                .eq('id', course.id);
            router.push('/courses');
        }
        catch (error) {
            console.error('Error archiving course:', error);
        }
    };
    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
        });
    };
    const formatSchedule = (schedule: {
        days?: string[];
        time?: string;
    } | null) => {
        if (!schedule)
            return null;
        const parts = [];
        if (schedule.days?.length) {
            parts.push(schedule.days.map(d => d.slice(0, 3)).join(', '));
        }
        if (schedule.time) {
            parts.push(schedule.time);
        }
        return parts.length ? parts.join(' at ') : null;
    };
    const getStatusColor = (status: string) => {
        switch (status) {
            case 'completed':
                return 'bg-green-100 text-green-700';
            case 'in_progress':
                return 'bg-blue-100 text-blue-700';
            case 'overdue':
                return 'bg-red-100 text-red-700';
            default:
                return 'bg-gray-100 text-gray-700';
        }
    };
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
    const scheduleText = formatSchedule(course.schedule as any);
    return (<div className="space-y-6">

      <div className="flex items-start justify-between">
        <div className="flex items-start gap-4">
          <Link href="/courses" className="p-2 hover:bg-gray-100 rounded-lg transition-colors mt-1">
            <ArrowLeft className="w-5 h-5 text-gray-600"/>
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <div className="w-4 h-4 rounded-full" style={{ backgroundColor: course.color || '#3B82F6' }}/>
              <h1 className="text-2xl font-bold text-gray-900">{course.name}</h1>
              {course.code && (<span className="px-2 py-0.5 bg-gray-100 text-gray-600 text-sm rounded">
                  {course.code}
                </span>)}
            </div>
            {course.description && (<p className="text-gray-600 mt-2 max-w-2xl">{course.description}</p>)}
          </div>
        </div>

        <div className="relative">
          <button onClick={() => setShowMenu(!showMenu)} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <MoreVertical className="w-5 h-5 text-gray-600"/>
          </button>

          {showMenu && (<>
              <div className="fixed inset-0 z-10" onClick={() => setShowMenu(false)}/>
              <div className="absolute right-0 mt-1 w-48 bg-white rounded-lg shadow-lg border py-1 z-20">
                <Link href={`/courses/${course.id}/edit`} className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">
                  <Edit className="w-4 h-4"/>
                  Edit Course
                </Link>
                <button onClick={handleArchive} className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 w-full text-left">
                  <Archive className="w-4 h-4"/>
                  Archive Course
                </button>
                <button onClick={() => {
                setShowMenu(false);
                setShowDeleteModal(true);
            }} className="flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50 w-full text-left">
                  <Trash2 className="w-4 h-4"/>
                  Delete Course
                </button>
              </div>
            </>)}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {course.professor && (<div className="bg-white rounded-xl border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-50 rounded-lg">
                <User className="w-5 h-5 text-blue-600"/>
              </div>
              <div>
                <p className="text-xs text-gray-500">Professor</p>
                <p className="font-medium text-gray-900">{course.professor}</p>
              </div>
            </div>
          </div>)}

        {scheduleText && (<div className="bg-white rounded-xl border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-50 rounded-lg">
                <Clock className="w-5 h-5 text-green-600"/>
              </div>
              <div>
                <p className="text-xs text-gray-500">Schedule</p>
                <p className="font-medium text-gray-900">{scheduleText}</p>
              </div>
            </div>
          </div>)}

        {(course.start_date || course.end_date) && (<div className="bg-white rounded-xl border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-50 rounded-lg">
                <Calendar className="w-5 h-5 text-purple-600"/>
              </div>
              <div>
                <p className="text-xs text-gray-500">Duration</p>
                <p className="font-medium text-gray-900">
                  {course.start_date && formatDate(course.start_date)}
                  {course.start_date && course.end_date && ' - '}
                  {course.end_date && formatDate(course.end_date)}
                </p>
              </div>
            </div>
          </div>)}
      </div>

      <div className="bg-white rounded-xl border">
        <div className="flex items-center justify-between p-4 border-b">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-gray-600"/>
            <h2 className="font-semibold text-gray-900">Assignments</h2>
            <span className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded-full">
              {course.assignments.length}
            </span>
          </div>
          <Link href={`/assignments/new?course=${course.id}`} className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700 font-medium">
            <Plus className="w-4 h-4"/>
            Add Assignment
          </Link>
        </div>

        {course.assignments.length > 0 ? (<div className="divide-y">
            {course.assignments.map((assignment) => (<Link key={assignment.id} href={`/assignments/${assignment.id}`} className="flex items-center justify-between p-4 hover:bg-gray-50 transition-colors">
                <div>
                  <p className="font-medium text-gray-900">{assignment.title}</p>
                  {assignment.due_date && (<p className="text-sm text-gray-500 mt-0.5">
                      Due: {formatDate(assignment.due_date ?? '')}
                    </p>)}
                </div>
                <span className={cn('px-2 py-1 text-xs font-medium rounded-full', getStatusColor(assignment.status ?? 'pending'))}>
                  {(assignment.status ?? 'pending').replace('_', ' ')}
                </span>
              </Link>))}
          </div>) : (<div className="p-8 text-center">
            <BookOpen className="w-10 h-10 text-gray-300 mx-auto mb-3"/>
            <p className="text-gray-500">No assignments yet</p>
            <Link href={`/assignments/new?course=${course.id}`} className="text-sm text-blue-600 hover:underline mt-1 inline-block">
              Create your first assignment
            </Link>
          </div>)}
      </div>

      <ClassScheduleTools courseId={course.id} courseName={course.name} onChanged={() => window.location.reload()}/>

      <div className="bg-white rounded-xl border">
        <div className="flex items-center justify-between p-4 border-b">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-gray-600"/>
            <h2 className="font-semibold text-gray-900">Materials</h2>
            <span className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded-full">
              {course.materials.length}
            </span>
          </div>
          <Link href={`/materials/upload?course=${course.id}`} className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700 font-medium">
            <Plus className="w-4 h-4"/>
            Upload Material
          </Link>
        </div>

        {course.materials.length > 0 ? (<div className="divide-y">
            {course.materials.map((material) => (<Link key={material.id} href={`/materials/${material.id}`} className="flex items-center justify-between p-4 hover:bg-gray-50 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-gray-100 rounded-lg">
                    <FileText className="w-4 h-4 text-gray-600"/>
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{material.title}</p>
                    <p className="text-sm text-gray-500 mt-0.5">
                      {material.material_type} • Added {formatDate(material.created_at ?? '')}
                    </p>
                  </div>
                </div>
              </Link>))}
          </div>) : (<div className="p-8 text-center">
            <FileText className="w-10 h-10 text-gray-300 mx-auto mb-3"/>
            <p className="text-gray-500">No materials yet</p>
            <Link href={`/materials/upload?course=${course.id}`} className="text-sm text-blue-600 hover:underline mt-1 inline-block">
              Upload your first material
            </Link>
          </div>)}
      </div>

      <ConfirmModal isOpen={showDeleteModal} onClose={() => setShowDeleteModal(false)} onConfirm={handleDelete} title="Delete Course" description={`Are you sure you want to permanently delete "${course.name}"? This will also delete all assignments, materials, and submissions for this course. This action cannot be undone.`} confirmText="Delete" variant="danger" isLoading={isDeleting}/>
    </div>);
}
