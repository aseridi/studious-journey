'use client';
import { useEffect, useState } from 'react';
import { iconForMaterial } from '@/lib/type-icons';
import { downloadMaterial } from '@/lib/materials/download';
import { useToast } from '@/components/ui/Toast';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Edit, Trash2, Download, ExternalLink, BookOpen, Calendar, FileText, MoreVertical, Loader2, Copy, Check, } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/Button';
import { ConfirmModal } from '@/components/ui/Modal';
import { materialTypeLabels, type MaterialType, } from '@/lib/validations/material';
import { cn, formatFileSize } from '@/lib/utils';
import type { Material, Course } from '@/types/database';
interface MaterialWithCourse extends Material {
    course: Pick<Course, 'id' | 'name' | 'color' | 'code'> | null;
}
const fileTypeNames: Record<string, string> = {
    'application/pdf': 'PDF Document',
    'application/msword': 'Word Document',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'Word Document',
    'application/vnd.ms-powerpoint': 'PowerPoint Presentation',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'PowerPoint Presentation',
    'text/plain': 'Text File',
    'text/markdown': 'Markdown File',
    'image/png': 'PNG Image',
    'image/jpeg': 'JPEG Image',
};
export default function MaterialDetailPage() {
    const { id } = useParams<{
        id: string;
    }>();
    const router = useRouter();
    const { user } = useAuth();
    const [material, setMaterial] = useState<MaterialWithCourse | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [showMenu, setShowMenu] = useState(false);
    const [copied, setCopied] = useState(false);
    const [isDownloading, setIsDownloading] = useState(false);
    const { error: showError } = useToast();
    const handleDownload = async () => {
        if (!material || isDownloading)
            return;
        setIsDownloading(true);
        const failure = await downloadMaterial(material.id);
        setIsDownloading(false);
        setShowMenu(false);
        if (failure)
            showError(failure);
    };
    useEffect(() => {
        const fetchMaterial = async () => {
            if (!user || !id)
                return;
            try {
                const response = await fetch(`/api/materials/${id}`);
                const data = await response.json();
                if (!response.ok) {
                    router.push('/materials');
                    return;
                }
                setMaterial(data.material);
            }
            catch (error) {
                console.error('Error fetching material:', error);
                router.push('/materials');
            }
            finally {
                setIsLoading(false);
            }
        };
        fetchMaterial();
    }, [user, id, router]);
    const handleDelete = async () => {
        if (!material)
            return;
        setIsDeleting(true);
        try {
            const response = await fetch(`/api/materials/${material.id}`, {
                method: 'DELETE',
            });
            if (response.ok) {
                router.push('/materials');
            }
        }
        catch (error) {
            console.error('Error deleting material:', error);
        }
        finally {
            setIsDeleting(false);
        }
    };
    const copyContent = async () => {
        if (!material?.raw_text)
            return;
        try {
            await navigator.clipboard.writeText(material.raw_text);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }
        catch (error) {
            console.error('Failed to copy:', error);
        }
    };
    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('en-US', {
            weekday: 'long',
            month: 'long',
            day: 'numeric',
            year: 'numeric',
        });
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
    const type = material.material_type as MaterialType;
    const TypeIcon = iconForMaterial(type);
    const typeLabel = materialTypeLabels[type] || 'Other';
    const fileTypeName = material.mime_type ? fileTypeNames[material.mime_type] || material.mime_type : null;
    return (<div className="space-y-6">

      <div className="flex items-start justify-between">
        <div className="flex items-start gap-4">
          <Link href="/materials" className="p-2 hover:bg-gray-100 rounded-lg transition-colors mt-1">
            <ArrowLeft className="w-5 h-5 text-gray-600"/>
          </Link>
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="text-2xl"><TypeIcon className="w-5 h-5"/></span>
              <span className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded-full">
                {typeLabel}
              </span>
            </div>
            <h1 className="text-2xl font-bold text-gray-900">{material.title}</h1>
            {material.course && (<Link href={`/courses/${material.course.id}`} className="inline-flex items-center gap-1 mt-2 text-sm hover:underline" style={{ color: material.course.color || '#6B7280' }}>
                <BookOpen className="w-4 h-4"/>
                {material.course.code
                ? `${material.course.code} - ${material.course.name}`
                : material.course.name}
              </Link>)}
          </div>
        </div>

        <div className="relative">
          <button onClick={() => setShowMenu(!showMenu)} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <MoreVertical className="w-5 h-5 text-gray-600"/>
          </button>

          {showMenu && (<>
              <div className="fixed inset-0 z-10" onClick={() => setShowMenu(false)}/>
              <div className="absolute right-0 mt-1 w-48 bg-white rounded-lg shadow-lg border py-1 z-20">
                <Link href={`/materials/${material.id}/edit`} className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50" onClick={() => setShowMenu(false)}>
                  <Edit className="w-4 h-4"/>
                  Edit Material
                </Link>
                {material.file_path && (<button onClick={handleDownload} disabled={isDownloading} className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 w-full text-left disabled:opacity-50">
                    <Download className="w-4 h-4"/>
                    {isDownloading ? 'Preparing…' : 'Download File'}
                  </button>)}
                {material.source_url && (<a href={material.source_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50" onClick={() => setShowMenu(false)}>
                    <ExternalLink className="w-4 h-4"/>
                    Open Source URL
                  </a>)}
                <button onClick={() => {
                setShowMenu(false);
                setShowDeleteModal(true);
            }} className="flex items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50 w-full text-left">
                  <Trash2 className="w-4 h-4"/>
                  Delete Material
                </button>
              </div>
            </>)}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

        <div className="bg-white rounded-xl border p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gray-50 rounded-lg">
              <Calendar className="w-5 h-5 text-gray-600"/>
            </div>
            <div>
              <p className="text-xs text-gray-500">Added</p>
              <p className="font-medium text-gray-900">
                {formatDate(material.created_at ?? '')}
              </p>
            </div>
          </div>
        </div>

        {material.file_path && (<div className="bg-white rounded-xl border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-50 rounded-lg">
                <FileText className="w-5 h-5 text-blue-600"/>
              </div>
              <div>
                <p className="text-xs text-gray-500">
                  {fileTypeName || 'File'}
                </p>
                <p className="font-medium text-gray-900">
                  {material.file_size ? formatFileSize(material.file_size) : 'Unknown size'}
                </p>
                {material.original_filename && (<p className="text-xs text-gray-400 truncate max-w-[150px]">
                    {material.original_filename}
                  </p>)}
              </div>
            </div>
          </div>)}

        {material.source_url && (<div className="bg-white rounded-xl border p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-50 rounded-lg">
                <ExternalLink className="w-5 h-5 text-purple-600"/>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs text-gray-500">Source</p>
                <a href={material.source_url} target="_blank" rel="noopener noreferrer" className="font-medium text-blue-600 hover:underline truncate block">
                  {new URL(material.source_url).hostname}
                </a>
              </div>
            </div>
          </div>)}
      </div>

      {material.raw_text && (<div className="bg-white rounded-xl border">
          <div className="flex items-center justify-between p-4 border-b">
            <h2 className="font-semibold text-gray-900">Content</h2>
            <Button variant="outline" size="sm" onClick={copyContent} className="gap-2">
              {copied ? (<>
                  <Check className="w-4 h-4"/>
                  Copied!
                </>) : (<>
                  <Copy className="w-4 h-4"/>
                  Copy
                </>)}
            </Button>
          </div>
          <div className="p-6">
            <pre className="whitespace-pre-wrap text-sm text-gray-700 font-mono bg-gray-50 rounded-lg p-4 max-h-96 overflow-y-auto">
              {material.raw_text}
            </pre>
          </div>
        </div>)}

      {material.file_path && material.mime_type?.startsWith('image/') && (<div className="bg-white rounded-xl border">
          <div className="p-4 border-b">
            <h2 className="font-semibold text-gray-900">Preview</h2>
          </div>
          <div className="p-6">
            <div className="bg-gray-100 rounded-lg p-4 text-center">
              <p className="text-gray-500">
                Image preview would be displayed here
              </p>
            </div>
          </div>
        </div>)}

      <div className="flex items-center gap-3">
        <Link href={`/materials/${material.id}/edit`}>
          <Button variant="outline" className="gap-2">
            <Edit className="w-4 h-4"/>
            Edit Material
          </Button>
        </Link>
        {material.file_path && (<Button variant="outline" className="gap-2">
            <Download className="w-4 h-4"/>
            Download
          </Button>)}
      </div>

      <ConfirmModal isOpen={showDeleteModal} onClose={() => setShowDeleteModal(false)} onConfirm={handleDelete} title="Delete Material" description={`Are you sure you want to delete "${material.title}"? This action cannot be undone.`} confirmText="Delete" variant="danger" isLoading={isDeleting}/>
    </div>);
}
