'use client';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { CourseForm } from '@/components/courses/CourseForm';
export default function NewCoursePage() {
    return (<div className="max-w-2xl mx-auto space-y-6">

      <div className="flex items-center gap-4">
        <Link href="/courses" className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
          <ArrowLeft className="w-5 h-5 text-gray-600"/>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Add New Course</h1>
          <p className="text-gray-600 mt-1">
            Create a new course to track your assignments and materials
          </p>
        </div>
      </div>

      <div className="bg-white rounded-xl border p-6">
        <CourseForm />
      </div>
    </div>);
}
