'use client';
import Link from 'next/link';
import { courseColor } from '@/lib/utils';
import { BookOpen, User, Calendar, MoreVertical, Edit, Trash2, Archive, FileText } from 'lucide-react';
import { useState } from 'react';
import type { Course } from '@/types/database';
interface CourseCardProps {
    course: Course;
    assignmentCount?: number;
    onEdit?: (course: Course) => void;
    onDelete?: (course: Course) => void;
    onArchive?: (course: Course) => void;
}
export function CourseCard({ course, assignmentCount = 0, onEdit, onDelete, onArchive, }: CourseCardProps) {
    const [showMenu, setShowMenu] = useState(false);
    return (<div className="bg-white rounded-xl border shadow-sm hover:shadow-md transition-shadow overflow-hidden">

      <div className="h-2" style={{ backgroundColor: courseColor(course.color) }}/>

      <div className="p-4">

        <div className="flex items-start justify-between gap-2 mb-3">
          <Link href={`/courses/${course.id}`} className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              {course.code && (<span className="px-2 py-0.5 text-xs font-medium rounded-full" style={{
                backgroundColor: `${courseColor(course.color)}20`,
                color: courseColor(course.color)
            }}>
                  {course.code}
                </span>)}
            </div>
            <h3 className="font-semibold text-gray-900 hover:text-blue-600 transition-colors truncate">
              {course.name}
            </h3>
          </Link>

          <div className="relative">
            <button onClick={() => setShowMenu(!showMenu)} className="p-1 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors">
              <MoreVertical className="w-4 h-4"/>
            </button>

            {showMenu && (<>
                <div className="fixed inset-0 z-40" onClick={() => setShowMenu(false)}/>
                <div className="absolute right-0 mt-1 w-40 bg-white rounded-lg shadow-lg border py-1 z-50">
                  {onEdit && (<button onClick={() => {
                    setShowMenu(false);
                    onEdit(course);
                }} className="flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 w-full">
                      <Edit className="w-4 h-4"/>
                      Edit
                    </button>)}
                  {onArchive && (<button onClick={() => {
                    setShowMenu(false);
                    onArchive(course);
                }} className="flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 w-full">
                      <Archive className="w-4 h-4"/>
                      Archive
                    </button>)}
                  {onDelete && (<button onClick={() => {
                    setShowMenu(false);
                    onDelete(course);
                }} className="flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 w-full">
                      <Trash2 className="w-4 h-4"/>
                      Delete
                    </button>)}
                </div>
              </>)}
          </div>
        </div>

        {course.description && (<p className="text-sm text-gray-600 mb-3 line-clamp-2">
            {course.description}
          </p>)}

        <div className="flex flex-wrap gap-3 text-sm text-gray-500">
          {course.professor && (<div className="flex items-center gap-1">
              <User className="w-4 h-4"/>
              <span className="truncate max-w-[120px]">{course.professor}</span>
            </div>)}
          {course.schedule && (course.schedule as any).days?.length > 0 && (<div className="flex items-center gap-1">
              <Calendar className="w-4 h-4"/>
              <span>{((course.schedule as any).days as string[]).slice(0, 2).map(d => d.slice(0, 3)).join(', ')}</span>
            </div>)}
          <div className="flex items-center gap-1">
            <FileText className="w-4 h-4"/>
            <span>{assignmentCount} assignment{assignmentCount !== 1 ? 's' : ''}</span>
          </div>
        </div>
      </div>

      <div className="px-4 py-3 bg-gray-50 border-t flex gap-2">
        <Link href={`/courses/${course.id}`} className="flex-1 text-center text-sm font-medium text-gray-700 hover:text-blue-600 py-1 rounded hover:bg-gray-100 transition-colors">
          View Details
        </Link>
        <Link href={`/chat?course=${course.id}`} className="flex-1 text-center text-sm font-medium text-blue-600 hover:text-blue-700 py-1 rounded hover:bg-blue-50 transition-colors">
          Ask AI
        </Link>
      </div>
    </div>);
}
