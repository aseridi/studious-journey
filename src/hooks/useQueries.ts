import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { Course, Assignment, Material, Notification } from '@/types/database';
export const queryKeys = {
    courses: ['courses'] as const,
    course: (id: string) => ['courses', id] as const,
    assignments: (filters?: Record<string, string>) => ['assignments', filters] as const,
    assignment: (id: string) => ['assignments', id] as const,
    materials: (filters?: Record<string, string>) => ['materials', filters] as const,
    material: (id: string) => ['materials', id] as const,
    notifications: ['notifications'] as const,
    stats: (range?: string) => ['stats', range] as const,
    profile: ['profile'] as const,
    context: ['context'] as const,
};
interface CoursesResponse {
    courses: Course[];
}
export function useCourses() {
    return useQuery({
        queryKey: queryKeys.courses,
        queryFn: async (): Promise<Course[]> => {
            const response = await fetch('/api/courses');
            if (!response.ok)
                throw new Error('Failed to fetch courses');
            const data: CoursesResponse = await response.json();
            return data.courses;
        },
    });
}
export function useCourse(id: string) {
    return useQuery({
        queryKey: queryKeys.course(id),
        queryFn: async (): Promise<Course> => {
            const response = await fetch(`/api/courses/${id}`);
            if (!response.ok)
                throw new Error('Failed to fetch course');
            const data = await response.json();
            return data.course;
        },
        enabled: !!id,
    });
}
export function useCreateCourse() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (courseData: Partial<Course>) => {
            const response = await fetch('/api/courses', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(courseData),
            });
            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || 'Failed to create course');
            }
            return response.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: queryKeys.courses });
        },
    });
}
export function useUpdateCourse() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async ({ id, data }: {
            id: string;
            data: Partial<Course>;
        }) => {
            const response = await fetch(`/api/courses/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });
            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || 'Failed to update course');
            }
            return response.json();
        },
        onSuccess: (_, { id }) => {
            queryClient.invalidateQueries({ queryKey: queryKeys.courses });
            queryClient.invalidateQueries({ queryKey: queryKeys.course(id) });
        },
    });
}
export function useDeleteCourse() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (id: string) => {
            const response = await fetch(`/api/courses/${id}?permanent=true`, {
                method: 'DELETE',
            });
            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || 'Failed to delete course');
            }
            return response.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: queryKeys.courses });
        },
    });
}
interface AssignmentsResponse {
    assignments: Assignment[];
    total: number;
}
export function useAssignments(filters?: Record<string, string>) {
    return useQuery({
        queryKey: queryKeys.assignments(filters),
        queryFn: async (): Promise<AssignmentsResponse> => {
            const params = new URLSearchParams(filters);
            const response = await fetch(`/api/assignments?${params.toString()}`);
            if (!response.ok)
                throw new Error('Failed to fetch assignments');
            return response.json();
        },
    });
}
export function useAssignment(id: string) {
    return useQuery({
        queryKey: queryKeys.assignment(id),
        queryFn: async (): Promise<Assignment> => {
            const response = await fetch(`/api/assignments/${id}`);
            if (!response.ok)
                throw new Error('Failed to fetch assignment');
            const data = await response.json();
            return data.assignment;
        },
        enabled: !!id,
    });
}
export function useCreateAssignment() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (assignmentData: Partial<Assignment>) => {
            const response = await fetch('/api/assignments', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(assignmentData),
            });
            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || 'Failed to create assignment');
            }
            return response.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['assignments'] });
        },
    });
}
export function useUpdateAssignment() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async ({ id, data }: {
            id: string;
            data: Partial<Assignment>;
        }) => {
            const response = await fetch(`/api/assignments/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });
            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || 'Failed to update assignment');
            }
            return response.json();
        },
        onSuccess: (_, { id }) => {
            queryClient.invalidateQueries({ queryKey: ['assignments'] });
            queryClient.invalidateQueries({ queryKey: queryKeys.assignment(id) });
        },
    });
}
export function useDeleteAssignment() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (id: string) => {
            const response = await fetch(`/api/assignments/${id}`, {
                method: 'DELETE',
            });
            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || 'Failed to delete assignment');
            }
            return response.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['assignments'] });
        },
    });
}
interface MaterialsResponse {
    materials: Material[];
    total: number;
}
export function useMaterials(filters?: Record<string, string>) {
    return useQuery({
        queryKey: queryKeys.materials(filters),
        queryFn: async (): Promise<MaterialsResponse> => {
            const params = new URLSearchParams(filters);
            const response = await fetch(`/api/materials?${params.toString()}`);
            if (!response.ok)
                throw new Error('Failed to fetch materials');
            return response.json();
        },
    });
}
export function useMaterial(id: string) {
    return useQuery({
        queryKey: queryKeys.material(id),
        queryFn: async (): Promise<Material> => {
            const response = await fetch(`/api/materials/${id}`);
            if (!response.ok)
                throw new Error('Failed to fetch material');
            const data = await response.json();
            return data.material;
        },
        enabled: !!id,
    });
}
export function useDeleteMaterial() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (id: string) => {
            const response = await fetch(`/api/materials/${id}`, {
                method: 'DELETE',
            });
            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || 'Failed to delete material');
            }
            return response.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['materials'] });
        },
    });
}
interface NotificationsResponse {
    notifications: Notification[];
    unreadCount: number;
    total: number;
}
export function useNotifications() {
    return useQuery({
        queryKey: queryKeys.notifications,
        queryFn: async (): Promise<NotificationsResponse> => {
            const response = await fetch('/api/notifications?limit=20');
            if (!response.ok)
                throw new Error('Failed to fetch notifications');
            return response.json();
        },
        refetchInterval: 60 * 1000,
    });
}
export function useMarkNotificationsRead() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (ids: string[] | 'all') => {
            const response = await fetch('/api/notifications', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(ids === 'all' ? { markAllRead: true } : { ids }),
            });
            if (!response.ok)
                throw new Error('Failed to mark as read');
            return response.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: queryKeys.notifications });
        },
    });
}
interface StatsResponse {
    summary: {
        totalAssignments: number;
        completedAssignments: number;
        inProgressAssignments: number;
        overdueAssignments: number;
        upcomingDeadlines: number;
        completionRate: number;
        totalStudyHours: number;
        currentWeek: number;
        totalSubmissions: number;
        avgValidationScore: number | null;
        activeCourses: number;
    };
    trends: {
        completions: {
            date: string;
            count: number;
        }[];
        submissions: {
            date: string;
            count: number;
        }[];
    };
    breakdown: {
        priority: Record<string, number>;
        status: Record<string, number>;
    };
}
export function useStats(range = '30') {
    return useQuery({
        queryKey: queryKeys.stats(range),
        queryFn: async (): Promise<StatsResponse> => {
            const response = await fetch(`/api/stats?range=${range}`);
            if (!response.ok)
                throw new Error('Failed to fetch stats');
            return response.json();
        },
    });
}
export function useProfile() {
    return useQuery({
        queryKey: queryKeys.profile,
        queryFn: async () => {
            const response = await fetch('/api/profile');
            if (!response.ok)
                throw new Error('Failed to fetch profile');
            const data = await response.json();
            return data.profile;
        },
    });
}
export function useUpdateProfile() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (data: Record<string, unknown>) => {
            const response = await fetch('/api/profile', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });
            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || 'Failed to update profile');
            }
            return response.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: queryKeys.profile });
        },
    });
}
export function useStudentContext() {
    return useQuery({
        queryKey: queryKeys.context,
        queryFn: async () => {
            const response = await fetch('/api/context');
            if (!response.ok)
                throw new Error('Failed to fetch context');
            const data = await response.json();
            return data.context;
        },
    });
}
export function useUpdateContext() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (data: Record<string, unknown>) => {
            const response = await fetch('/api/context', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });
            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || 'Failed to update context');
            }
            return response.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: queryKeys.context });
        },
    });
}
