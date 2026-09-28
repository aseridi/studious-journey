'use client';
import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Plus, Search, Filter, FileText, CheckCircle2, Trash2, SortAsc, SortDesc, } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/Button';
import { AssignmentCard } from '@/components/assignments/AssignmentCard';
import { ConfirmModal } from '@/components/ui/Modal';
import { AssignmentsPageSkeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { assignmentStatuses, assignmentPriorities, type AssignmentStatus, } from '@/lib/validations/assignment';
import { cn } from '@/lib/utils';
import type { Assignment, Course } from '@/types/database';
interface AssignmentWithCourse extends Assignment {
    course: Pick<Course, 'id' | 'name' | 'color' | 'code'> | null;
}
type SortField = 'due_date' | 'created_at' | 'title' | 'priority';
type SortOrder = 'asc' | 'desc';
export default function AssignmentsPage() {
    const { user } = useAuth();
    const { success, error: showError } = useToast();
    const [assignments, setAssignments] = useState<AssignmentWithCourse[]>([]);
    const [courses, setCourses] = useState<Course[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [total, setTotal] = useState(0);
    const [search, setSearch] = useState('');
    const [courseFilter, setCourseFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('');
    const [priorityFilter, setPriorityFilter] = useState('');
    const [sortBy, setSortBy] = useState<SortField>('due_date');
    const [sortOrder, setSortOrder] = useState<SortOrder>('asc');
    const [showFilters, setShowFilters] = useState(false);
    const [selectionMode, setSelectionMode] = useState(false);
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [deleteId, setDeleteId] = useState<string | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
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
        };
        fetchCourses();
    }, [user]);
    const fetchAssignments = useCallback(async () => {
        if (!user)
            return;
        setIsLoading(true);
        try {
            const params = new URLSearchParams({
                sortBy,
                sortOrder,
            });
            if (search)
                params.append('search', search);
            if (courseFilter)
                params.append('courseId', courseFilter);
            if (statusFilter)
                params.append('status', statusFilter);
            if (priorityFilter)
                params.append('priority', priorityFilter);
            const response = await fetch(`/api/assignments?${params}`);
            const data = await response.json();
            if (response.ok) {
                setAssignments(data.assignments || []);
                setTotal(data.total || 0);
            }
        }
        catch (error) {
            console.error('Error fetching assignments:', error);
            showError('Failed to load', 'Could not load assignments');
        }
        finally {
            setIsLoading(false);
        }
    }, [user, search, courseFilter, statusFilter, priorityFilter, sortBy, sortOrder, showError]);
    useEffect(() => {
        fetchAssignments();
    }, [fetchAssignments]);
    const handleStatusChange = async (id: string, status: AssignmentStatus) => {
        try {
            const response = await fetch(`/api/assignments/${id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status }),
            });
            if (response.ok) {
                await fetchAssignments();
                success('Status updated', `Assignment marked as ${status}`);
            }
        }
        catch (error) {
            console.error('Error updating assignment:', error);
            showError('Update failed', 'Could not update assignment status');
        }
    };
    const handleDelete = (id: string) => {
        setDeleteId(id);
        setShowDeleteModal(true);
    };
    const confirmDelete = async () => {
        if (!deleteId)
            return;
        setIsDeleting(true);
        try {
            const response = await fetch(`/api/assignments/${deleteId}`, {
                method: 'DELETE',
            });
            if (response.ok) {
                await fetchAssignments();
                setShowDeleteModal(false);
                setDeleteId(null);
                success('Deleted', 'Assignment has been deleted');
            }
        }
        catch (error) {
            console.error('Error deleting assignment:', error);
            showError('Delete failed', 'Could not delete assignment');
        }
        finally {
            setIsDeleting(false);
        }
    };
    const handleSelect = (id: string, selected: boolean) => {
        const newSelection = new Set(selectedIds);
        if (selected) {
            newSelection.add(id);
        }
        else {
            newSelection.delete(id);
        }
        setSelectedIds(newSelection);
    };
    const handleSelectAll = () => {
        if (selectedIds.size === assignments.length) {
            setSelectedIds(new Set());
        }
        else {
            setSelectedIds(new Set(assignments.map((a) => a.id)));
        }
    };
    const handleBulkComplete = async () => {
        if (selectedIds.size === 0)
            return;
        try {
            const response = await fetch('/api/assignments/bulk', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ids: Array.from(selectedIds),
                    action: 'complete',
                }),
            });
            if (response.ok) {
                await fetchAssignments();
                setSelectedIds(new Set());
                setSelectionMode(false);
                success('Completed', `${selectedIds.size} assignments marked as complete`);
            }
        }
        catch (error) {
            console.error('Error completing assignments:', error);
            showError('Action failed', 'Could not complete assignments');
        }
    };
    const handleBulkDelete = async () => {
        if (selectedIds.size === 0)
            return;
        try {
            const response = await fetch('/api/assignments/bulk', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ids: Array.from(selectedIds),
                    action: 'delete',
                }),
            });
            if (response.ok) {
                await fetchAssignments();
                setSelectedIds(new Set());
                setSelectionMode(false);
                success('Deleted', `${selectedIds.size} assignments deleted`);
            }
        }
        catch (error) {
            console.error('Error deleting assignments:', error);
            showError('Action failed', 'Could not delete assignments');
        }
    };
    const toggleSort = (field: SortField) => {
        if (sortBy === field) {
            setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
        }
        else {
            setSortBy(field);
            setSortOrder('asc');
        }
    };
    const activeFiltersCount = [courseFilter, statusFilter, priorityFilter].filter(Boolean).length;
    const pendingCount = assignments.filter((a) => a.status === 'pending').length;
    const overdueCount = assignments.filter((a) => a.status === 'overdue').length;
    const completedCount = assignments.filter((a) => a.status === 'completed').length;
    if (isLoading && assignments.length === 0) {
        return <AssignmentsPageSkeleton />;
    }
    return (<div className="space-y-6">

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Assignments</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            {total} total • {pendingCount} pending • {overdueCount} overdue
          </p>
        </div>

        <Link href="/assignments/new">
          <Button className="gap-2">
            <Plus className="w-4 h-4"/>
            New Assignment
          </Button>
        </Link>
      </div>

      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">

          <div className="relative flex-1 w-full sm:max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"/>
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search assignments..." className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-800 dark:border-gray-600 dark:text-white"/>
          </div>

          <button onClick={() => setShowFilters(!showFilters)} className={cn('flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-lg transition-colors', showFilters || activeFiltersCount > 0
            ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400'
            : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600')}>
            <Filter className="w-4 h-4"/>
            Filters
            {activeFiltersCount > 0 && (<span className="px-1.5 py-0.5 text-xs bg-blue-600 text-white rounded-full">
                {activeFiltersCount}
              </span>)}
          </button>

          <button onClick={() => {
            setSelectionMode(!selectionMode);
            setSelectedIds(new Set());
        }} className={cn('px-3 py-2 text-sm font-medium rounded-lg transition-colors', selectionMode
            ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400'
            : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600')}>
            {selectionMode ? 'Cancel Selection' : 'Select'}
          </button>

          <div className="flex items-center gap-2">
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value as SortField)} className="px-3 py-2 text-sm border rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:border-gray-600 dark:text-white">
              <option value="due_date">Due Date</option>
              <option value="created_at">Created</option>
              <option value="title">Title</option>
              <option value="priority">Priority</option>
            </select>
            <button onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg">
              {sortOrder === 'asc' ? (<SortAsc className="w-4 h-4 text-gray-600 dark:text-gray-400"/>) : (<SortDesc className="w-4 h-4 text-gray-600 dark:text-gray-400"/>)}
            </button>
          </div>
        </div>

        {showFilters && (<div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-4">
            <div className="flex flex-wrap items-center gap-4">

              <div className="flex items-center gap-2">
                <label className="text-sm text-gray-600 dark:text-gray-400">Course:</label>
                <select value={courseFilter} onChange={(e) => setCourseFilter(e.target.value)} className="px-3 py-1.5 text-sm border rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:border-gray-600 dark:text-white">
                  <option value="">All courses</option>
                  {courses.map((course) => (<option key={course.id} value={course.id}>
                      {course.code ? `${course.code} - ` : ''}
                      {course.name}
                    </option>))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <label className="text-sm text-gray-600 dark:text-gray-400">Status:</label>
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-1.5 text-sm border rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:border-gray-600 dark:text-white">
                  <option value="">All statuses</option>
                  {assignmentStatuses.map((status) => (<option key={status} value={status}>
                      {status.replace('_', ' ')}
                    </option>))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <label className="text-sm text-gray-600 dark:text-gray-400">Priority:</label>
                <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} className="px-3 py-1.5 text-sm border rounded-lg focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:border-gray-600 dark:text-white">
                  <option value="">All priorities</option>
                  {assignmentPriorities.map((priority) => (<option key={priority} value={priority}>
                      {priority}
                    </option>))}
                </select>
              </div>

              {activeFiltersCount > 0 && (<button onClick={() => {
                    setCourseFilter('');
                    setStatusFilter('');
                    setPriorityFilter('');
                }} className="text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300">
                  Clear all
                </button>)}
            </div>
          </div>)}

        {selectionMode && selectedIds.size > 0 && (<div className="flex items-center gap-3 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
            <input type="checkbox" checked={selectedIds.size === assignments.length} onChange={handleSelectAll} className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"/>
            <span className="text-sm text-blue-700 dark:text-blue-400 font-medium">
              {selectedIds.size} selected
            </span>
            <div className="flex items-center gap-2 ml-auto">
              <button onClick={handleBulkComplete} className="flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-green-700 dark:text-green-400 bg-green-100 dark:bg-green-900/30 rounded-lg hover:bg-green-200 dark:hover:bg-green-900/40">
                <CheckCircle2 className="w-4 h-4"/>
                Complete
              </button>
              <button onClick={handleBulkDelete} className="flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-red-700 dark:text-red-400 bg-red-100 dark:bg-red-900/30 rounded-lg hover:bg-red-200 dark:hover:bg-red-900/40">
                <Trash2 className="w-4 h-4"/>
                Delete
              </button>
            </div>
          </div>)}
      </div>

      {assignments.length > 0 ? (<div className="space-y-3">
          {assignments.map((assignment) => (<AssignmentCard key={assignment.id} assignment={assignment} onStatusChange={handleStatusChange} onDelete={handleDelete} selectable={selectionMode} selected={selectedIds.has(assignment.id)} onSelect={handleSelect}/>))}
        </div>) : (<div className="text-center py-20 bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700">
          <FileText className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-4"/>
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
            No assignments found
          </h3>
          <p className="text-gray-500 dark:text-gray-400 mb-6">
            {search || activeFiltersCount > 0
                ? 'Try adjusting your search or filters'
                : 'Create your first assignment to get started'}
          </p>
          {!search && activeFiltersCount === 0 && (<Link href="/assignments/new">
              <Button className="gap-2">
                <Plus className="w-4 h-4"/>
                Create Assignment
              </Button>
            </Link>)}
        </div>)}

      <ConfirmModal isOpen={showDeleteModal} onClose={() => {
            setShowDeleteModal(false);
            setDeleteId(null);
        }} onConfirm={confirmDelete} title="Delete Assignment" description="Are you sure you want to delete this assignment? This action cannot be undone." confirmText="Delete" variant="danger" isLoading={isDeleting}/>
    </div>);
}
