'use client';
import { useEffect, useState, useCallback } from 'react';
import { TrendingUp, CheckCircle, Clock, AlertTriangle, Target, BarChart3, Calendar, FileText, Loader2, BookOpen, } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
interface Stats {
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
        priority: {
            low: number;
            medium: number;
            high: number;
            critical: number;
        };
        status: {
            not_started: number;
            in_progress: number;
            submitted: number;
            completed: number;
            overdue: number;
        };
    };
}
type TimeRange = '7' | '14' | '30' | '90';
export default function ProgressPage() {
    const { user } = useAuth();
    const [stats, setStats] = useState<Stats | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [range, setRange] = useState<TimeRange>('30');
    const fetchStats = useCallback(async () => {
        if (!user)
            return;
        setIsLoading(true);
        try {
            const response = await fetch(`/api/stats?range=${range}`);
            const data = await response.json();
            if (response.ok) {
                setStats(data);
            }
        }
        catch (error) {
            console.error('Error fetching stats:', error);
        }
        finally {
            setIsLoading(false);
        }
    }, [user, range]);
    useEffect(() => {
        fetchStats();
    }, [fetchStats]);
    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    };
    const maxCompletions = stats?.trends.completions
        ? Math.max(...stats.trends.completions.map(t => t.count), 1)
        : 1;
    const maxSubmissions = stats?.trends.submissions
        ? Math.max(...stats.trends.submissions.map(t => t.count), 1)
        : 1;
    if (isLoading) {
        return (<div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600"/>
      </div>);
    }
    if (!stats) {
        return (<div className="text-center py-20">
        <p className="text-gray-500">Failed to load statistics</p>
      </div>);
    }
    const statusColors = {
        not_started: 'bg-gray-200',
        in_progress: 'bg-blue-500',
        submitted: 'bg-yellow-500',
        completed: 'bg-green-500',
        overdue: 'bg-red-500',
    };
    const priorityColors = {
        low: 'bg-gray-300',
        medium: 'bg-yellow-400',
        high: 'bg-orange-500',
        critical: 'bg-red-500',
    };
    return (<div className="space-y-6">

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Progress Dashboard</h1>
          <p className="text-gray-600 mt-1">
            Track your academic progress and study habits
          </p>
        </div>

        <select value={range} onChange={(e) => setRange(e.target.value as TimeRange)} className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white">
          <option value="7">Last 7 days</option>
          <option value="14">Last 14 days</option>
          <option value="30">Last 30 days</option>
          <option value="90">Last 90 days</option>
        </select>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-100 rounded-lg">
              <CheckCircle className="w-5 h-5 text-green-600"/>
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{stats.summary.completionRate}%</p>
              <p className="text-sm text-gray-500">Completion Rate</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <FileText className="w-5 h-5 text-blue-600"/>
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">
                {stats.summary.completedAssignments}/{stats.summary.totalAssignments}
              </p>
              <p className="text-sm text-gray-500">Completed</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-orange-100 rounded-lg">
              <Clock className="w-5 h-5 text-orange-600"/>
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{stats.summary.upcomingDeadlines}</p>
              <p className="text-sm text-gray-500">Due This Week</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-red-100 rounded-lg">
              <AlertTriangle className="w-5 h-5 text-red-600"/>
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{stats.summary.overdueAssignments}</p>
              <p className="text-sm text-gray-500">Overdue</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-purple-100 rounded-lg">
              <TrendingUp className="w-5 h-5 text-purple-600"/>
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">Week {stats.summary.currentWeek}</p>
              <p className="text-sm text-gray-500">Current Semester</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-100 rounded-lg">
              <BookOpen className="w-5 h-5 text-indigo-600"/>
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{stats.summary.activeCourses}</p>
              <p className="text-sm text-gray-500">Active Courses</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-teal-100 rounded-lg">
              <Target className="w-5 h-5 text-teal-600"/>
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{stats.summary.totalSubmissions}</p>
              <p className="text-sm text-gray-500">Submissions</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-100 rounded-lg">
              <BarChart3 className="w-5 h-5 text-amber-600"/>
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">
                {stats.summary.avgValidationScore !== null
            ? `${Math.round(stats.summary.avgValidationScore * 100)}%`
            : '—'}
              </p>
              <p className="text-sm text-gray-500">Avg Quality Score</p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">

        <div className="bg-white rounded-xl border p-6">
          <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-green-600"/>
            Completions Over Time
          </h2>

          <div className="h-48 flex items-end gap-1">
            {stats.trends.completions.slice(-14).map((item, index) => (<div key={item.date} className="flex-1 flex flex-col items-center gap-1">
                <div className="w-full bg-green-500 rounded-t transition-all hover:bg-green-600" style={{
                height: `${(item.count / maxCompletions) * 100}%`,
                minHeight: item.count > 0 ? '8px' : '2px',
            }} title={`${item.count} completions`}/>
                {index % 2 === 0 && (<span className="text-xs text-gray-400 transform -rotate-45 origin-left whitespace-nowrap">
                    {formatDate(item.date)}
                  </span>)}
              </div>))}
          </div>

          <div className="mt-4 pt-4 border-t text-center">
            <p className="text-sm text-gray-500">
              <span className="font-medium text-gray-900">
                {stats.trends.completions.reduce((sum, t) => sum + t.count, 0)}
              </span>{' '}
              completions in selected period
            </p>
          </div>
        </div>

        <div className="bg-white rounded-xl border p-6">
          <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <FileText className="w-5 h-5 text-blue-600"/>
            Submissions Over Time
          </h2>

          <div className="h-48 flex items-end gap-1">
            {stats.trends.submissions.slice(-14).map((item, index) => (<div key={item.date} className="flex-1 flex flex-col items-center gap-1">
                <div className="w-full bg-blue-500 rounded-t transition-all hover:bg-blue-600" style={{
                height: `${(item.count / maxSubmissions) * 100}%`,
                minHeight: item.count > 0 ? '8px' : '2px',
            }} title={`${item.count} submissions`}/>
                {index % 2 === 0 && (<span className="text-xs text-gray-400 transform -rotate-45 origin-left whitespace-nowrap">
                    {formatDate(item.date)}
                  </span>)}
              </div>))}
          </div>

          <div className="mt-4 pt-4 border-t text-center">
            <p className="text-sm text-gray-500">
              <span className="font-medium text-gray-900">
                {stats.trends.submissions.reduce((sum, t) => sum + t.count, 0)}
              </span>{' '}
              submissions in selected period
            </p>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">

        <div className="bg-white rounded-xl border p-6">
          <h2 className="font-semibold text-gray-900 mb-4">Assignment Status</h2>

          <div className="space-y-3">
            {Object.entries(stats.breakdown.status).map(([status, count]) => {
            const total = stats.summary.totalAssignments || 1;
            const percentage = Math.round((count / total) * 100);
            return (<div key={status}>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="text-gray-600 capitalize">
                      {status.replace('_', ' ')}
                    </span>
                    <span className="font-medium text-gray-900">
                      {count} ({percentage}%)
                    </span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div className={cn('h-full rounded-full transition-all', statusColors[status as keyof typeof statusColors])} style={{ width: `${percentage}%` }}/>
                  </div>
                </div>);
        })}
          </div>
        </div>

        <div className="bg-white rounded-xl border p-6">
          <h2 className="font-semibold text-gray-900 mb-4">Priority Distribution</h2>

          <div className="space-y-3">
            {Object.entries(stats.breakdown.priority).map(([priority, count]) => {
            const total = stats.summary.totalAssignments || 1;
            const percentage = Math.round((count / total) * 100);
            return (<div key={priority}>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="text-gray-600 capitalize">{priority}</span>
                    <span className="font-medium text-gray-900">
                      {count} ({percentage}%)
                    </span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div className={cn('h-full rounded-full transition-all', priorityColors[priority as keyof typeof priorityColors])} style={{ width: `${percentage}%` }}/>
                  </div>
                </div>);
        })}
          </div>
        </div>
      </div>

      {(stats.summary.overdueAssignments > 0 || stats.summary.completionRate < 50) && (<div className="bg-amber-50 border border-amber-200 rounded-xl p-6">
          <h3 className="font-semibold text-amber-900 mb-3">Study Tips</h3>
          <ul className="space-y-2 text-sm text-amber-800">
            {stats.summary.overdueAssignments > 0 && (<li>
                • You have {stats.summary.overdueAssignments} overdue assignment(s). Consider tackling these first!
              </li>)}
            {stats.summary.completionRate < 50 && (<li>
                • Your completion rate is {stats.summary.completionRate}%. Try breaking large tasks into smaller chunks.
              </li>)}
            {stats.summary.inProgressAssignments > 3 && (<li>
                • You have {stats.summary.inProgressAssignments} assignments in progress. Focus on completing some before starting new ones.
              </li>)}
          </ul>
        </div>)}
    </div>);
}
