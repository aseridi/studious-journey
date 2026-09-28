'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Plus, Search, Grid3X3, List, BookOpen, Filter } from 'lucide-react';
import { useCourses, useDeleteCourse } from '@/hooks/useQueries';
import { CourseCard } from '@/components/courses/CourseCard';
import { ConfirmModal } from '@/components/ui/Modal';
import { CoursesPageSkeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { cn } from '@/lib/utils';
import type { Course } from '@/types/database';
import { createClient } from '@/lib/supabase/client';
type ViewMode = 'grid' | 'list';
export default function CoursesPage() {
    const router = useRouter();
    const { success, error: showError } = useToast();
    const [searchQuery, setSearchQuery] = useState('');
    const [viewMode, setViewMode] = useState<ViewMode>('grid');
    const [showArchived, setShowArchived] = useState(false);
    const [courseToDelete, setCourseToDelete] = useState<Course | null>(null);
    const { data: courses = [], isLoading, error } = useCourses();
    const deleteMutation = useDeleteCourse();
    const filteredCourses = courses.filter((course) => {
        if (showArchived !== !course.is_active)
            return false;
        const query = searchQuery.toLowerCase();
        return (course.name.toLowerCase().includes(query) ||
            course.code?.toLowerCase().includes(query) ||
            course.professor?.toLowerCase().includes(query));
    });
    const handleEdit = (course: Course) => {
        router.push(`/courses/${course.id}/edit`);
    };
    const handleArchive = async (course: Course) => {
        const supabase = createClient();
        try {
            const { error: archiveError } = await supabase
                .from('courses')
                .update({ is_active: false })
                .eq('id', course.id);
            if (archiveError)
                throw archiveError;
            success('Course archived', `"${course.name}" has been archived`);
        }
        catch (err) {
            console.error('Error archiving course:', err);
            showError('Archive failed', 'Could not archive the course');
        }
    };
    const handleDelete = async () => {
        if (!courseToDelete)
            return;
        try {
            await deleteMutation.mutateAsync(courseToDelete.id);
            success('Course deleted', `"${courseToDelete.name}" has been permanently deleted`);
            setCourseToDelete(null);
        }
        catch (err) {
            console.error('Error deleting course:', err);
            showError('Delete failed', 'Could not delete the course');
        }
    };
    if (isLoading) {
        return <CoursesPageSkeleton />;
    }
    if (error) {
        return (<div className="text-center py-12">
        <div className="text-red-500 dark:text-red-400 mb-2">Failed to load courses</div>
        <p className="text-gray-500 dark:text-gray-400 text-sm">{error.message}</p>
      </div>);
    }
    return (<div className="space-y-6">

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Courses</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Manage your courses and track your progress
          </p>
        </div>
        <Link href="/courses/new" className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium transition-colors">
          <Plus className="w-5 h-5"/>
          Add Course
        </Link>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">

        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 dark:text-gray-600"/>
          <input type="text" placeholder="Search courses..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full pl-10 pr-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-800 dark:border-gray-600 dark:text-white"/>
        </div>

        <div className="flex items-center gap-2">
          <button onClick={() => setShowArchived(!showArchived)} className={cn('flex items-center gap-2 px-3 py-2 rounded-lg border text-sm font-medium transition-colors', showArchived
            ? 'bg-gray-100 dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300'
            : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700')}>
            <Filter className="w-4 h-4"/>
            {showArchived ? 'Archived' : 'Active'}
          </button>

          <div className="flex border dark:border-gray-700 rounded-lg overflow-hidden">
            <button onClick={() => setViewMode('grid')} className={cn('p-2 transition-colors', viewMode === 'grid'
            ? 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white'
            : 'bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700')}>
              <Grid3X3 className="w-5 h-5"/>
            </button>
            <button onClick={() => setViewMode('list')} className={cn('p-2 transition-colors border-l dark:border-gray-700', viewMode === 'list'
            ? 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white'
            : 'bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700')}>
              <List className="w-5 h-5"/>
            </button>
          </div>
        </div>
      </div>

      {filteredCourses.length > 0 ? (<div className={cn(viewMode === 'grid'
                ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'
                : 'space-y-3')}>
          {filteredCourses.map((course) => (<CourseCard key={course.id} course={course} assignmentCount={(course as any).assignmentCount || 0} onEdit={handleEdit} onDelete={(c) => setCourseToDelete(c)} onArchive={handleArchive}/>))}
        </div>) : (<div className="text-center py-12 bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700">
          <BookOpen className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-4"/>
          {searchQuery ? (<>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                No courses found
              </h3>
              <p className="text-gray-500 dark:text-gray-400">
                Try adjusting your search query
              </p>
            </>) : showArchived ? (<>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                No archived courses
              </h3>
              <p className="text-gray-500 dark:text-gray-400">
                Courses you archive will appear here
              </p>
            </>) : (<>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                No courses yet
              </h3>
              <p className="text-gray-500 dark:text-gray-400 mb-4">
                Add your first course to get started
              </p>
              <Link href="/courses/new" className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium transition-colors">
                <Plus className="w-5 h-5"/>
                Add Course
              </Link>
            </>)}
        </div>)}

      <ConfirmModal isOpen={!!courseToDelete} onClose={() => setCourseToDelete(null)} onConfirm={handleDelete} title="Delete Course" description={`Are you sure you want to permanently delete "${courseToDelete?.name}"? This will also delete all assignments, materials, and submissions for this course. This action cannot be undone.`} confirmText="Delete" variant="danger" isLoading={deleteMutation.isPending}/>
    </div>);
}
