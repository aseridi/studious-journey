'use client';
import { useState } from 'react';
import { iconForMaterial } from '@/lib/type-icons';
import { downloadMaterial } from '@/lib/materials/download';
import { useToast } from '@/components/ui/Toast';
import Link from 'next/link';
import { FileText, Download, MoreVertical, Trash2, Edit, ExternalLink, BookOpen, Calendar, Sparkles, } from 'lucide-react';
import { cn, formatFileSize } from '@/lib/utils';
import { materialTypeLabels, type MaterialType, } from '@/lib/validations/material';
import type { Material, Course } from '@/types/database';
interface MaterialWithCourse extends Material {
    course: Pick<Course, 'id' | 'name' | 'color' | 'code'> | null;
}
interface MaterialCardProps {
    material: MaterialWithCourse;
    onDelete?: (id: string) => void;
    onAnalyze?: (material: MaterialWithCourse) => void;
    isSelected?: boolean;
    onSelect?: (id: string) => void;
    selectionMode?: boolean;
}
export function MaterialCard({ material, onDelete, onAnalyze, isSelected = false, onSelect, selectionMode = false, }: MaterialCardProps) {
    const [showMenu, setShowMenu] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [isDownloading, setIsDownloading] = useState(false);
    const { error: showError } = useToast();
    const type = material.material_type as MaterialType;
    const TypeIcon = iconForMaterial(type);
    const typeLabel = materialTypeLabels[type] || 'Other';
    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
        });
    };
    const handleDelete = async () => {
        if (!onDelete || isDeleting)
            return;
        setIsDeleting(true);
        try {
            const response = await fetch(`/api/materials/${material.id}`, {
                method: 'DELETE',
            });
            if (response.ok) {
                onDelete(material.id);
            }
            else {
                const body = await response.json().catch(() => ({}));
                showError(body.error || `Could not delete this material (${response.status}).`);
            }
        }
        catch (error) {
            console.error('Error deleting material:', error);
            showError('Could not reach the server. Check your connection and try again.');
        }
        finally {
            setIsDeleting(false);
            setShowMenu(false);
        }
    };
    const handleDownload = async (e: React.MouseEvent) => {
        e.stopPropagation();
        if (isDownloading)
            return;
        setIsDownloading(true);
        const failure = await downloadMaterial(material.id);
        setIsDownloading(false);
        setShowMenu(false);
        if (failure)
            showError(failure);
    };
    const handleCardClick = (e: React.MouseEvent) => {
        if (selectionMode && onSelect) {
            e.preventDefault();
            onSelect(material.id);
        }
    };
    return (<div className={cn('bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-4 hover:shadow-md transition-all cursor-pointer group', isSelected && 'ring-2 ring-blue-500 border-blue-500', selectionMode && 'hover:ring-2 hover:ring-blue-300')} onClick={handleCardClick}>
      <div className="flex items-start gap-3">

        {selectionMode && (<div className="pt-1">
            <input type="checkbox" checked={isSelected} onChange={() => onSelect?.(material.id)} className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500" onClick={(e) => e.stopPropagation()}/>
          </div>)}

        <div className="flex-shrink-0 w-10 h-10 bg-gray-100 dark:bg-gray-700 rounded-lg
                        flex items-center justify-center text-gray-600 dark:text-gray-300">
          <TypeIcon className="w-5 h-5"/>
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <Link href={`/materials/${material.id}`} className="font-medium text-gray-900 hover:text-blue-600 line-clamp-1" onClick={(e) => selectionMode && e.preventDefault()}>
                {material.title}
              </Link>

              <div className="flex items-center gap-2 mt-1 flex-wrap">
                <span className="px-2 py-0.5 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 text-xs rounded-full">
                  {typeLabel}
                </span>

                {material.course && (<Link href={`/courses/${material.course.id}`} className="flex items-center gap-1 text-xs hover:underline" style={{ color: material.course.color || '#6B7280' }} onClick={(e) => selectionMode && e.preventDefault()}>
                    <BookOpen className="w-3 h-3"/>
                    {material.course.code || material.course.name}
                  </Link>)}

                {material.has_analysis && (<span className="px-2 py-0.5 bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 text-xs rounded-full flex items-center gap-1">
                    <Sparkles className="w-3 h-3"/>
                    Analyzed
                  </span>)}
              </div>
            </div>

            {!selectionMode && (<div className="relative">
                <button onClick={(e) => {
                e.stopPropagation();
                setShowMenu(!showMenu);
            }} className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors opacity-0 group-hover:opacity-100">
                  <MoreVertical className="w-4 h-4 text-gray-500"/>
                </button>

                {showMenu && (<>
                    <div className="fixed inset-0 z-10" onClick={(e) => {
                    e.stopPropagation();
                    setShowMenu(false);
                }}/>
                    <div className="absolute right-0 mt-1 w-48 bg-white dark:bg-gray-800 rounded-lg shadow-lg border dark:border-gray-700 py-1 z-20">
                      <Link href={`/materials/${material.id}`} className="flex items-center gap-2 px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700" onClick={(e) => e.stopPropagation()}>
                        <ExternalLink className="w-4 h-4"/>
                        View Details
                      </Link>
                      <Link href={`/materials/${material.id}/edit`} className="flex items-center gap-2 px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700" onClick={(e) => e.stopPropagation()}>
                        <Edit className="w-4 h-4"/>
                        Edit
                      </Link>
                      {material.file_path && onAnalyze && (<button onClick={(e) => {
                        e.stopPropagation();
                        onAnalyze(material);
                        setShowMenu(false);
                    }} className="flex items-center gap-2 px-3 py-2 text-sm text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-900/30 w-full text-left">
                          <Sparkles className="w-4 h-4"/>
                          Analyze Material
                        </button>)}
                      {material.file_path && (<button onClick={handleDownload} disabled={isDownloading} className="flex items-center gap-2 px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 w-full text-left disabled:opacity-50">
                          <Download className="w-4 h-4"/>
                          {isDownloading ? 'Preparing…' : 'Download'}
                        </button>)}
                      <button onClick={(e) => {
                    e.stopPropagation();
                    handleDelete();
                }} disabled={isDeleting} className="flex items-center gap-2 px-3 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 w-full text-left disabled:opacity-50">
                        <Trash2 className="w-4 h-4"/>
                        {isDeleting ? 'Deleting...' : 'Delete'}
                      </button>
                    </div>
                  </>)}
              </div>)}
          </div>

          {material.raw_text && (<p className="text-sm text-gray-500 mt-2 line-clamp-2">
              {material.raw_text.substring(0, 150)}
              {material.raw_text.length > 150 && '...'}
            </p>)}

          <div className="flex items-center gap-3 mt-3 text-xs text-gray-400">
            <span className="flex items-center gap-1">
              <Calendar className="w-3 h-3"/>
              {formatDate(material.created_at ?? '')}
            </span>
            {material.file_size && (<span className="flex items-center gap-1">
                <FileText className="w-3 h-3"/>
                {formatFileSize(material.file_size)}
              </span>)}
            {material.original_filename && (<span className="truncate max-w-[150px]" title={material.original_filename}>
                {material.original_filename}
              </span>)}
          </div>
        </div>
      </div>
    </div>);
}
