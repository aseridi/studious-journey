'use client';
import { useEffect, useState } from 'react';
import { courseColor } from '@/lib/utils';
import Link from 'next/link';
import { Calendar, FileText, MessageSquare, TrendingUp, Clock, AlertTriangle, CheckCircle, Loader2, Plus } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { createClient } from '@/lib/supabase/client';
import type { Assignment, Course, StudentContext } from '@/types/database';
interface DashboardData {
    assignments: (Assignment & {
        courses: Pick<Course, 'name' | 'code' | 'color'> | null;
    })[];
    courses: Course[];
    studentContext: StudentContext | null;
    stats: {
        activeAssignments: number;
        completedThisMonth: number;
        daysToNextDue: number | null;
    };
}
export default function DashboardPage() {
    const { user, profile } = useAuth();
    const [data, setData] = useState<DashboardData | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    useEffect(() => {
        const fetchDashboardData = async () => {
            if (!user)
                return;
            const supabase = createClient();
            try {
                const { data: assignments } = await supabase
                    .from('assignments')
                    .select('*, courses(name, code, color)')
                    .eq('user_id', user.id)
                    .gte('due_date', new Date().toISOString())
                    .in('status', ['not_started', 'in_progress', 'overdue'])
                    .order('due_date', { ascending: true })
                    .limit(5);
                const { data: courses } = await supabase
                    .from('courses')
                    .select('*')
                    .eq('user_id', user.id)
                    .eq('is_active', true);
                const { data: studentContext } = await supabase
                    .from('student_context')
                    .select('*')
                    .eq('user_id', user.id)
                    .is('course_id', null)
                    .single();
                const { count: activeCount } = await supabase
                    .from('assignments')
                    .select('*', { count: 'exact', head: true })
                    .eq('user_id', user.id)
                    .in('status', ['not_started', 'in_progress']);
                const monthStart = new Date();
                monthStart.setDate(1);
                monthStart.setHours(0, 0, 0, 0);
                const { count: completedCount } = await supabase
                    .from('assignments')
                    .select('*', { count: 'exact', head: true })
                    .eq('user_id', user.id)
                    .eq('status', 'completed')
                    .gte('updated_at', monthStart.toISOString());
                let daysToNextDue: number | null = null;
                if (assignments && assignments.length > 0) {
                    const nextDue = new Date(assignments[0].due_date);
                    const now = new Date();
                    daysToNextDue = Math.ceil((nextDue.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
                }
                setData({
                    assignments: assignments || [],
                    courses: courses || [],
                    studentContext,
                    stats: {
                        activeAssignments: activeCount || 0,
                        completedThisMonth: completedCount || 0,
                        daysToNextDue,
                    },
                });
            }
            catch (error) {
                console.error('Error fetching dashboard data:', error);
            }
            finally {
                setIsLoading(false);
            }
        };
        fetchDashboardData();
    }, [user]);
    const firstName = profile?.full_name?.split(' ')[0] || 'there';
    if (isLoading) {
        return (<div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600 dark:text-blue-400"/>
      </div>);
    }
    if (!data?.courses.length) {
        return (<div className="space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Welcome, {firstName}! </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Let&apos;s get your study space set up.
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-8 text-center max-w-xl mx-auto">
          <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
            <Plus className="w-8 h-8 text-blue-600 dark:text-blue-400"/>
          </div>
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
            Add your first course
          </h2>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            Start by adding the courses you&apos;re taking this semester.
            Then you can add assignments, upload materials, and get personalized help.
          </p>
          <Link href="/courses/new" className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium transition-colors">
            <Plus className="w-5 h-5"/>
            Add Course
          </Link>
        </div>
      </div>);
    }
    const activeReminders = data.assignments.filter(a => a.notification_active && !a.work_validated).length;
    return (<div className="space-y-8">

      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Welcome back, {firstName}! </h1>
        <p className="text-gray-600 dark:text-gray-400 mt-1">
          Here&apos;s what&apos;s happening with your studies this week.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
              <FileText className="w-5 h-5 text-blue-600 dark:text-blue-400"/>
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{data.stats.activeAssignments}</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">Active Assignments</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-orange-100 dark:bg-orange-900/30 rounded-lg">
              <Clock className="w-5 h-5 text-orange-600 dark:text-orange-400"/>
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {data.stats.daysToNextDue !== null ? data.stats.daysToNextDue : '—'}
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400">Days to Next Due</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg">
              <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400"/>
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{data.stats.completedThisMonth}</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">Completed This Month</p>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
              <TrendingUp className="w-5 h-5 text-purple-600 dark:text-purple-400"/>
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                Week {data.studentContext?.current_week || 1}
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400">Current Semester</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">

        <div className="lg:col-span-2 bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700">
          <div className="flex items-center justify-between p-4 border-b dark:border-gray-700">
            <h2 className="font-semibold text-gray-900 dark:text-white">Upcoming Assignments</h2>
            <Link href="/assignments" className="text-sm text-blue-600 hover:text-blue-700 font-medium">
              View all →
            </Link>
          </div>
          {data.assignments.length > 0 ? (<div className="divide-y dark:divide-gray-700">
              {data.assignments.map((assignment) => {
                const dueDate = new Date(assignment.due_date);
                const now = new Date();
                const daysUntil = Math.ceil((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
                return (<Link key={assignment.id} href={`/assignments/${assignment.id}`} className="block p-4 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          {assignment.courses && (<span className="px-2 py-0.5 text-xs font-medium rounded-full" style={{
                            backgroundColor: `${assignment.courses.color}20`,
                            color: assignment.courses.color || '#3B82F6'
                        }}>
                              {assignment.courses.code || assignment.courses.name}
                            </span>)}
                          {assignment.status === 'not_started' && (<span className="px-2 py-0.5 text-xs font-medium rounded-full bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400">
                              Not started
                            </span>)}
                          {assignment.status === 'in_progress' && (<span className="px-2 py-0.5 text-xs font-medium rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
                              In progress
                            </span>)}
                        </div>
                        <h3 className="font-medium text-gray-900 dark:text-white">{assignment.title}</h3>
                      </div>
                      <div className="text-right">
                        <p className={`text-sm font-medium ${daysUntil <= 1 ? 'text-red-600 dark:text-red-400' :
                        daysUntil <= 3 ? 'text-orange-600 dark:text-orange-400' :
                            daysUntil <= 7 ? 'text-yellow-600 dark:text-yellow-400' :
                                'text-gray-600 dark:text-gray-400'}`}>
                          {daysUntil === 0 ? 'Today' :
                        daysUntil === 1 ? 'Tomorrow' :
                            `${daysUntil} days`}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {dueDate.toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric'
                    })}
                        </p>
                      </div>
                    </div>
                  </Link>);
            })}
            </div>) : (<div className="p-8 text-center text-gray-500 dark:text-gray-400">
              <FileText className="w-12 h-12 mx-auto mb-3 text-gray-300 dark:text-gray-600"/>
              <p>No upcoming assignments</p>
              <Link href="/assignments/new" className="text-blue-600 hover:text-blue-700 text-sm font-medium mt-2 inline-block">
                Add your first assignment →
              </Link>
            </div>)}
        </div>

        <div className="space-y-6">

          <div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-4">
            <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Quick Actions</h2>
            <div className="space-y-2">
              <Link href="/chat" className="flex items-center gap-3 p-3 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors group">
                <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg group-hover:bg-blue-200 dark:group-hover:bg-blue-900/50 transition-colors">
                  <MessageSquare className="w-4 h-4 text-blue-600 dark:text-blue-400"/>
                </div>
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Ask StudyBuddy</span>
              </Link>
              <Link href="/assignments/new" className="flex items-center gap-3 p-3 rounded-lg hover:bg-green-50 dark:hover:bg-green-900/20 transition-colors group">
                <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg group-hover:bg-green-200 dark:group-hover:bg-green-900/50 transition-colors">
                  <FileText className="w-4 h-4 text-green-600 dark:text-green-400"/>
                </div>
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Add Assignment</span>
              </Link>
              <Link href="/materials/parse" className="flex items-center gap-3 p-3 rounded-lg hover:bg-purple-50 dark:hover:bg-purple-900/20 transition-colors group">
                <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg group-hover:bg-purple-200 dark:group-hover:bg-purple-900/50 transition-colors">
                  <Calendar className="w-4 h-4 text-purple-600 dark:text-purple-400"/>
                </div>
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Parse Announcement</span>
              </Link>
            </div>
          </div>

          {data.studentContext?.recent_topics_studied && data.studentContext.recent_topics_studied.length > 0 && (<div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-4">
              <h2 className="font-semibold text-gray-900 dark:text-white mb-4">Recent Topics</h2>
              <div className="flex flex-wrap gap-2">
                {data.studentContext.recent_topics_studied.slice(0, 8).map((topic, i) => (<span key={i} className="px-3 py-1 text-sm bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-full">
                    {topic}
                  </span>))}
              </div>
            </div>)}

          {activeReminders > 0 && (<div className="bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-xl p-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-orange-600 dark:text-orange-400 flex-shrink-0 mt-0.5"/>
                <div>
                  <h3 className="font-medium text-orange-800 dark:text-orange-300">
                    {activeReminders} Reminder{activeReminders > 1 ? 's' : ''} Active
                  </h3>
                  <p className="text-sm text-orange-700 dark:text-orange-400 mt-1">
                    Submit work on your assignments to silence reminders.
                  </p>
                  <Link href="/assignments" className="text-sm font-medium text-orange-800 dark:text-orange-300 hover:text-orange-900 dark:hover:text-orange-200 mt-2 inline-block">
                    View assignments →
                  </Link>
                </div>
              </div>
            </div>)}

          <div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-gray-900 dark:text-white">Your Courses</h2>
              <Link href="/courses" className="text-sm text-blue-600 hover:text-blue-700 font-medium">
                View all
              </Link>
            </div>
            <div className="space-y-2">
              {data.courses.slice(0, 4).map((course) => (<Link key={course.id} href={`/courses/${course.id}`} className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: courseColor(course.color) }}/>
                  <span className="text-sm text-gray-700 dark:text-gray-300 truncate">
                    {course.code ? `${course.code} - ` : ''}{course.name}
                  </span>
                </Link>))}
            </div>
          </div>
        </div>
      </div>
    </div>);
}
