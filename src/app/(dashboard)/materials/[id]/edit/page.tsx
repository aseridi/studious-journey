'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Loader2, Save } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/Button';
import { materialTypes, materialTypeLabels, type MaterialType, } from '@/lib/validations/material';
import type { Material, Course } from '@/types/database';
export default function EditMaterialPage() {
    const { id } = useParams<{
        id: string;
    }>();
    const router = useRouter();
    const { user } = useAuth();
    const [material, setMaterial] = useState<Material | null>(null);
    const [courses, setCourses] = useState<Course[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState('');
    const [title, setTitle] = useState('');
    const [type, setType] = useState<MaterialType>('other');
    const [courseId, setCourseId] = useState('');
    const [content, setContent] = useState('');
    const [sourceUrl, setSourceUrl] = useState('');
    useEffect(() => {
        const fetchData = async () => {
            if (!user || !id)
                return;
            try {
                const [materialResponse, coursesResult] = await Promise.all([
                    fetch(`/api/materials/${id}`),
                    createClient()
                        .from('courses')
                        .select('*')
                        .eq('user_id', user.id)
                        .eq('is_active', true)
                        .order('name'),
                ]);
                const materialData = await materialResponse.json();
                if (!materialResponse.ok) {
                    router.push('/materials');
                    return;
                }
                setMaterial(materialData.material);
                setCourses(coursesResult.data || []);
                setTitle(materialData.material.title);
                setType(materialData.material.material_type as MaterialType);
                setCourseId(materialData.material.course_id);
                setContent(materialData.material.raw_text || '');
                setSourceUrl(materialData.material.source_url || '');
            }
            catch (error) {
                console.error('Error fetching data:', error);
                router.push('/materials');
            }
            finally {
                setIsLoading(false);
            }
        };
        fetchData();
    }, [user, id, router]);
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setIsSaving(true);
        try {
            const response = await fetch(`/api/materials/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    title,
                    type,
                    courseId,
                    content: content || null,
                    sourceUrl: sourceUrl || null,
                }),
            });
            const data = await response.json();
            if (!response.ok) {
                setError(data.error || 'Failed to update material');
                return;
            }
            router.push(`/materials/${id}`);
        }
        catch (error) {
            setError('Failed to update material');
        }
        finally {
            setIsSaving(false);
        }
    };
    if (isLoading) {
        return (<div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600"/>
      </div>);
    }
    if (!material) {
        return (<div className="text-center py-20">
        <h2 className="text-xl font-semibold text-gray-900">Material not found</h2>
        <Link href="/materials" className="text-blue-600 hover:underline mt-2 block">
          Back to materials
        </Link>
      </div>);
    }
    return (<div className="max-w-2xl mx-auto space-y-6">

      <div className="flex items-center gap-4">
        <Link href={`/materials/${id}`} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
          <ArrowLeft className="w-5 h-5 text-gray-600"/>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Edit Material</h1>
          <p className="text-gray-600 mt-1">
            Update the details for {material.title}
          </p>
        </div>
      </div>

      <div className="bg-white rounded-xl border p-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (<div className="p-3 bg-red-50 text-red-600 rounded-lg text-sm">
              {error}
            </div>)}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Title <span className="text-red-500">*</span>
            </label>
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} required className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="Enter material title"/>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Course <span className="text-red-500">*</span>
              </label>
              <select value={courseId} onChange={(e) => setCourseId(e.target.value)} required className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">Select a course</option>
                {courses.map((course) => (<option key={course.id} value={course.id}>
                    {course.code ? `${course.code} - ${course.name}` : course.name}
                  </option>))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Type
              </label>
              <select value={type} onChange={(e) => setType(e.target.value as MaterialType)} className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500">
                {materialTypes.map((t) => (<option key={t} value={t}>
                    {materialTypeLabels[t]}
                  </option>))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Content
            </label>
            <textarea value={content} onChange={(e) => setContent(e.target.value)} rows={8} className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm" placeholder="Enter or paste content here..."/>
            <p className="text-xs text-gray-500 mt-1">
              Optional. Paste notes, summaries, or any text content.
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Source URL
            </label>
            <input type="url" value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="https://..."/>
            <p className="text-xs text-gray-500 mt-1">
              Optional. Link to the original source of this material.
            </p>
          </div>

          {material.file_path && (<div className="bg-gray-50 rounded-lg p-4">
              <p className="text-sm font-medium text-gray-700 mb-2">Attached File</p>
              <p className="text-sm text-gray-600">
                {material.original_filename || 'File attached'}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Files cannot be changed. Delete and re-upload if needed.
              </p>
            </div>)}

          <div className="flex items-center justify-end gap-3 pt-4 border-t">
            <Link href={`/materials/${id}`}>
              <Button variant="outline" type="button">
                Cancel
              </Button>
            </Link>
            <Button type="submit" disabled={isSaving} className="gap-2">
              {isSaving ? (<>
                  <Loader2 className="w-4 h-4 animate-spin"/>
                  Saving...
                </>) : (<>
                  <Save className="w-4 h-4"/>
                  Save Changes
                </>)}
            </Button>
          </div>
        </form>
      </div>
    </div>);
}
