'use client';
import { useState, useRef, useCallback } from 'react';
import { Upload, X, FileText, Loader2, AlertCircle, CheckCircle } from 'lucide-react';
import { cn, formatFileSize } from '@/lib/utils';
import { supportedFileTypes, maxFileSize, materialTypes, type MaterialType } from '@/lib/validations/material';
import { Button } from '@/components/ui/Button';
import type { Course } from '@/types/database';
interface FileUploaderProps {
    courseId: string;
    courses?: Course[];
    onUploadComplete?: (material: unknown) => void;
    onCancel?: () => void;
}
interface UploadingFile {
    file: File;
    progress: number;
    status: 'pending' | 'uploading' | 'success' | 'error';
    error?: string;
    materialId?: string;
}
const acceptedExtensions = Object.values(supportedFileTypes).flat().join(',');
export function FileUploader({ courseId, courses = [], onUploadComplete, onCancel, }: FileUploaderProps) {
    const [isDragging, setIsDragging] = useState(false);
    const [uploadingFiles, setUploadingFiles] = useState<UploadingFile[]>([]);
    const [selectedCourseId, setSelectedCourseId] = useState(courseId);
    const [selectedType, setSelectedType] = useState<MaterialType>('other');
    const fileInputRef = useRef<HTMLInputElement>(null);
    const allowedMimeTypes = Object.keys(supportedFileTypes);
    const validateFile = (file: File): string | null => {
        if (!allowedMimeTypes.includes(file.type)) {
            return `File type "${file.type || 'unknown'}" is not supported`;
        }
        if (file.size > maxFileSize) {
            return `File size exceeds ${formatFileSize(maxFileSize)} limit`;
        }
        return null;
    };
    const uploadFile = async (uploadingFile: UploadingFile) => {
        const formData = new FormData();
        formData.append('file', uploadingFile.file);
        formData.append('courseId', selectedCourseId);
        formData.append('type', selectedType);
        try {
            setUploadingFiles((prev) => prev.map((f) => f.file === uploadingFile.file ? { ...f, status: 'uploading' as const, progress: 0 } : f));
            const response = await fetch('/api/materials/upload', {
                method: 'POST',
                body: formData,
            });
            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.error || 'Upload failed');
            }
            setUploadingFiles((prev) => prev.map((f) => f.file === uploadingFile.file
                ? { ...f, status: 'success' as const, progress: 100, materialId: data.material.id }
                : f));
            onUploadComplete?.(data.material);
        }
        catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Upload failed';
            setUploadingFiles((prev) => prev.map((f) => f.file === uploadingFile.file ? { ...f, status: 'error' as const, error: errorMessage } : f));
        }
    };
    const handleFiles = useCallback((files: FileList | null) => {
        if (!files || files.length === 0)
            return;
        const newFiles: UploadingFile[] = [];
        Array.from(files).forEach((file) => {
            const error = validateFile(file);
            newFiles.push({
                file,
                progress: 0,
                status: error ? 'error' : 'pending',
                error: error || undefined,
            });
        });
        setUploadingFiles((prev) => [...prev, ...newFiles]);
        newFiles
            .filter((f) => f.status === 'pending')
            .forEach((f) => {
            uploadFile(f);
        });
    }, [selectedCourseId, selectedType]);
    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(true);
    };
    const handleDragLeave = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
    };
    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
        handleFiles(e.dataTransfer.files);
    };
    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        handleFiles(e.target.files);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };
    const removeFile = (file: File) => {
        setUploadingFiles((prev) => prev.filter((f) => f.file !== file));
    };
    const retryUpload = (uploadingFile: UploadingFile) => {
        setUploadingFiles((prev) => prev.map((f) => f.file === uploadingFile.file ? { ...f, status: 'pending' as const, error: undefined } : f));
        uploadFile(uploadingFile);
    };
    const completedCount = uploadingFiles.filter((f) => f.status === 'success').length;
    const hasErrors = uploadingFiles.some((f) => f.status === 'error');
    const isUploading = uploadingFiles.some((f) => f.status === 'uploading');
    return (<div className="space-y-4">

      {courses.length > 0 && (<div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Course
            </label>
            <select value={selectedCourseId} onChange={(e) => setSelectedCourseId(e.target.value)} className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm">
              {courses.map((course) => (<option key={course.id} value={course.id}>
                  {course.code ? `${course.code} - ${course.name}` : course.name}
                </option>))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Material Type
            </label>
            <select value={selectedType} onChange={(e) => setSelectedType(e.target.value as MaterialType)} className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm">
              {materialTypes.map((type) => (<option key={type} value={type}>
                  {type.replace('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase())}
                </option>))}
            </select>
          </div>
        </div>)}

      <div onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop} onClick={() => fileInputRef.current?.click()} className={cn('border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all', isDragging
            ? 'border-blue-500 bg-blue-50'
            : 'border-gray-300 hover:border-gray-400 hover:bg-gray-50')}>
        <input ref={fileInputRef} type="file" multiple accept={acceptedExtensions} onChange={handleFileSelect} className="hidden"/>

        <Upload className={cn('w-10 h-10 mx-auto mb-3', isDragging ? 'text-blue-500' : 'text-gray-400')}/>

        <p className="text-sm font-medium text-gray-900">
          {isDragging ? 'Drop files here' : 'Drag & drop files here'}
        </p>
        <p className="text-xs text-gray-500 mt-1">
          or click to browse
        </p>
        <p className="text-xs text-gray-400 mt-2">
          PDF, DOC, DOCX, PPT, PPTX, TXT, MD, PNG, JPG up to {formatFileSize(maxFileSize)}
        </p>
      </div>

      {uploadingFiles.length > 0 && (<div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-gray-700">
              {completedCount} of {uploadingFiles.length} uploaded
            </span>
            {hasErrors && (<span className="text-red-600 text-xs">
                Some files failed to upload
              </span>)}
          </div>

          <div className="space-y-2 max-h-60 overflow-y-auto">
            {uploadingFiles.map((uploadingFile, index) => (<div key={`${uploadingFile.file.name}-${index}`} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <FileText className="w-5 h-5 text-gray-400 flex-shrink-0"/>

                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {uploadingFile.file.name}
                  </p>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-gray-500">
                      {formatFileSize(uploadingFile.file.size)}
                    </span>

                    {uploadingFile.status === 'uploading' && (<span className="text-xs text-blue-600">Uploading...</span>)}
                    {uploadingFile.status === 'success' && (<span className="text-xs text-green-600 flex items-center gap-1">
                        <CheckCircle className="w-3 h-3"/>
                        Uploaded
                      </span>)}
                    {uploadingFile.status === 'error' && (<span className="text-xs text-red-600 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3"/>
                        {uploadingFile.error}
                      </span>)}
                  </div>
                </div>

                {uploadingFile.status === 'uploading' && (<Loader2 className="w-5 h-5 text-blue-500 animate-spin flex-shrink-0"/>)}

                {uploadingFile.status === 'error' && (<button onClick={() => retryUpload(uploadingFile)} className="text-xs text-blue-600 hover:underline flex-shrink-0">
                    Retry
                  </button>)}

                <button onClick={() => removeFile(uploadingFile.file)} className="p-1 hover:bg-gray-200 rounded flex-shrink-0">
                  <X className="w-4 h-4 text-gray-500"/>
                </button>
              </div>))}
          </div>
        </div>)}

      <div className="flex items-center justify-end gap-3 pt-2">
        {onCancel && (<Button variant="outline" onClick={onCancel} disabled={isUploading}>
            Cancel
          </Button>)}
        <Button onClick={() => fileInputRef.current?.click()} disabled={isUploading}>
          {isUploading ? (<>
              <Loader2 className="w-4 h-4 mr-2 animate-spin"/>
              Uploading...
            </>) : (<>
              <Upload className="w-4 h-4 mr-2"/>
              Select Files
            </>)}
        </Button>
      </div>
    </div>);
}
