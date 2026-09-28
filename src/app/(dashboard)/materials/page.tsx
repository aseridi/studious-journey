'use client';
import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { Search, Filter, Plus, Upload, FileText, Loader2, BookOpen, LayoutGrid, List, Trash2, X, Sparkles, } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { MaterialCard } from '@/components/materials/MaterialCard';
import { FileUploader } from '@/components/materials/FileUploader';
import { SyllabusAnalyzer } from '@/components/materials/SyllabusAnalyzer';
import { MaterialAnalysisModal } from '@/components/materials/MaterialAnalysisModal';
import { materialTypes, materialTypeLabels, type MaterialType, } from '@/lib/validations/material';
import { cn } from '@/lib/utils';
import type { Material, Course } from '@/types/database';
interface MaterialWithCourse extends Material {
    course: Pick<Course, 'id' | 'name' | 'color' | 'code'> | null;
}
type ViewMode = 'grid' | 'list';
export default function MaterialsPage() {
    const { user } = useAuth();
    const [materials, setMaterials] = useState<MaterialWithCourse[]>([]);
    const [courses, setCourses] = useState<Course[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCourseId, setSelectedCourseId] = useState<string>('');
    const [selectedType, setSelectedType] = useState<string>('');
    const [viewMode, setViewMode] = useState<ViewMode>('grid');
    const [showFilters, setShowFilters] = useState(false);
    const [showUploadModal, setShowUploadModal] = useState(false);
    const [showAnalyzeModal, setShowAnalyzeModal] = useState(false);
    const [showMaterialAnalysisModal, setShowMaterialAnalysisModal] = useState(false);
    const [selectedMaterial, setSelectedMaterial] = useState<MaterialWithCourse | null>(null);
    const [analysisResults, setAnalysisResults] = useState<any>(null);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [selectionMode, setSelectionMode] = useState(false);
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const fetchMaterials = useCallback(async () => {
        if (!user)
            return;
        try {
            const params = new URLSearchParams();
            if (selectedCourseId)
                params.set('courseId', selectedCourseId);
            if (selectedType)
                params.set('type', selectedType);
            if (searchQuery)
                params.set('search', searchQuery);
            const response = await fetch(`/api/materials?${params.toString()}`);
            const data = await response.json();
            if (response.ok) {
                setMaterials(data.materials);
            }
        }
        catch (error) {
            console.error('Error fetching materials:', error);
        }
        finally {
            setIsLoading(false);
        }
    }, [user, selectedCourseId, selectedType, searchQuery]);
    const fetchCourses = useCallback(async () => {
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
    }, [user]);
    useEffect(() => {
        fetchCourses();
    }, [fetchCourses]);
    useEffect(() => {
        fetchMaterials();
    }, [fetchMaterials]);
    const handleMaterialDeleted = (id: string) => {
        setMaterials((prev) => prev.filter((m) => m.id !== id));
        selectedIds.delete(id);
        setSelectedIds(new Set(selectedIds));
    };
    const handleUploadComplete = (material: unknown) => {
        fetchMaterials();
    };
    const handleAnalyzeMaterial = async (material: MaterialWithCourse) => {
        setSelectedMaterial(material);
        setShowMaterialAnalysisModal(true);
        setIsAnalyzing(true);
        setAnalysisResults(null);
        try {
            const hasExistingAnalysis = material.has_analysis;
            if (hasExistingAnalysis) {
                try {
                    const existingResponse = await fetch(`/api/materials/${material.id}/analysis`);
                    if (existingResponse.ok) {
                        const existingData = await existingResponse.json();
                        setAnalysisResults(existingData);
                        setIsAnalyzing(false);
                        return;
                    }
                }
                catch (error) {
                    console.log('No saved analysis found, running new analysis...');
                }
            }
            const response = await fetch('/api/materials/analyze-material', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ materialId: material.id })
            });
            const data = await response.json();
            if (response.ok) {
                setAnalysisResults(data);
                setMaterials(prev => prev.map(m => m.id === material.id
                    ? { ...m, has_analysis: true } as MaterialWithCourse
                    : m));
            }
            else {
                throw new Error(data.error || 'Analysis failed');
            }
        }
        catch (error: any) {
            console.error('Error analyzing material:', error);
            alert(`Failed to analyze material: ${error.message}`);
            setShowMaterialAnalysisModal(false);
        }
        finally {
            setIsAnalyzing(false);
        }
    };
    const toggleSelection = (id: string) => {
        const newSelected = new Set(selectedIds);
        if (newSelected.has(id)) {
            newSelected.delete(id);
        }
        else {
            newSelected.add(id);
        }
        setSelectedIds(newSelected);
    };
    const selectAll = () => {
        if (selectedIds.size === materials.length) {
            setSelectedIds(new Set());
        }
        else {
            setSelectedIds(new Set(materials.map((m) => m.id)));
        }
    };
    const handleBulkDelete = async () => {
        if (selectedIds.size === 0)
            return;
        if (!confirm(`Delete ${selectedIds.size} material(s)? This action cannot be undone.`)) {
            return;
        }
        try {
            const deletePromises = Array.from(selectedIds).map((id) => fetch(`/api/materials/${id}`, { method: 'DELETE' }));
            await Promise.all(deletePromises);
            setMaterials((prev) => prev.filter((m) => !selectedIds.has(m.id)));
            setSelectedIds(new Set());
            setSelectionMode(false);
        }
        catch (error) {
            console.error('Error deleting materials:', error);
        }
    };
    const exitSelectionMode = () => {
        setSelectionMode(false);
        setSelectedIds(new Set());
    };
    const getTypeStats = () => {
        const stats: Record<string, number> = {};
        materials.forEach((m) => {
            const key = m.material_type ?? 'other';
            stats[key] = (stats[key] || 0) + 1;
        });
        return stats;
    };
    const typeStats = getTypeStats();
    if (isLoading) {
        return (<div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600"/>
      </div>);
    }
    return (<div className="space-y-6">

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Materials</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            {materials.length} material{materials.length !== 1 ? 's' : ''} in your library
          </p>
        </div>

        <div className="flex items-center gap-2">
          {selectionMode ? (<>
              <Button variant="outline" size="sm" onClick={exitSelectionMode}>
                Cancel
              </Button>
              <Button variant="danger" size="sm" onClick={handleBulkDelete} disabled={selectedIds.size === 0} className="gap-2">
                <Trash2 className="w-4 h-4"/>
                Delete ({selectedIds.size})
              </Button>
            </>) : (<>
              <Button variant="outline" size="sm" onClick={() => setSelectionMode(true)} disabled={materials.length === 0}>
                Select
              </Button>
              <Button onClick={() => setShowUploadModal(true)} className="gap-2">
                <Upload className="w-4 h-4"/>
                Upload
              </Button>
              <Button onClick={() => setShowAnalyzeModal(true)} className="gap-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700">
                <Sparkles className="w-4 h-4"/>
                Analyze Syllabus
              </Button>
            </>)}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"/>
          <input type="text" placeholder="Search materials..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="w-full pl-10 pr-4 py-2 border dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"/>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowFilters(!showFilters)} className={cn('gap-2', showFilters && 'bg-gray-100 dark:bg-gray-700')}>
            <Filter className="w-4 h-4"/>
            Filters
            {(selectedCourseId || selectedType) && (<span className="w-2 h-2 bg-blue-500 rounded-full"/>)}
          </Button>

          <div className="border-l h-6 mx-1"/>

          <div className="flex rounded-lg border dark:border-gray-600 bg-white dark:bg-gray-800">
            <button onClick={() => setViewMode('grid')} className={cn('p-2 rounded-l-lg transition-colors', viewMode === 'grid' ? 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300')}>
              <LayoutGrid className="w-4 h-4"/>
            </button>
            <button onClick={() => setViewMode('list')} className={cn('p-2 rounded-r-lg transition-colors', viewMode === 'list' ? 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300')}>
              <List className="w-4 h-4"/>
            </button>
          </div>
        </div>
      </div>

      {showFilters && (<div className="bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700 p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-medium text-gray-900 dark:text-white">Filter Materials</h3>
            {(selectedCourseId || selectedType) && (<button onClick={() => {
                    setSelectedCourseId('');
                    setSelectedType('');
                }} className="text-sm text-blue-600 hover:underline">
                Clear all
              </button>)}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Course
              </label>
              <select value={selectedCourseId} onChange={(e) => setSelectedCourseId(e.target.value)} className="w-full px-3 py-2 border dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">All Courses</option>
                {courses.map((course) => (<option key={course.id} value={course.id}>
                    {course.code ? `${course.code} - ${course.name}` : course.name}
                  </option>))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Material Type
              </label>
              <select value={selectedType} onChange={(e) => setSelectedType(e.target.value)} className="w-full px-3 py-2 border dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">All Types</option>
                {materialTypes.map((type) => (<option key={type} value={type}>
                    {materialTypeLabels[type]} ({typeStats[type] || 0})
                  </option>))}
              </select>
            </div>
          </div>
        </div>)}

      {selectionMode && materials.length > 0 && (<div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <input type="checkbox" checked={selectedIds.size === materials.length} onChange={selectAll} className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"/>
            <span className="text-sm text-blue-800 dark:text-blue-300">
              {selectedIds.size === 0
                ? 'Select materials'
                : `${selectedIds.size} selected`}
            </span>
          </div>
        </div>)}

      {materials.length > 0 ? (<div className={cn(viewMode === 'grid'
                ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'
                : 'space-y-3')}>
          {materials.map((material) => (<MaterialCard key={material.id} material={material} onDelete={handleMaterialDeleted} onAnalyze={handleAnalyzeMaterial} isSelected={selectedIds.has(material.id)} onSelect={toggleSelection} selectionMode={selectionMode}/>))}
        </div>) : (<div className="text-center py-16 bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-700">
          <FileText className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-4"/>
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No materials yet</h3>
          <p className="text-gray-500 dark:text-gray-400 mb-6 max-w-md mx-auto">
            {searchQuery || selectedCourseId || selectedType
                ? 'No materials match your filters. Try adjusting your search.'
                : 'Upload your first study material to get started. You can upload PDFs, documents, slides, and more.'}
          </p>
          {!searchQuery && !selectedCourseId && !selectedType && (<Button onClick={() => setShowUploadModal(true)} className="gap-2">
              <Upload className="w-4 h-4"/>
              Upload Materials
            </Button>)}
        </div>)}

      <Modal isOpen={showUploadModal} onClose={() => setShowUploadModal(false)} title="Upload Materials" size="lg">
        {courses.length > 0 ? (<FileUploader courseId={courses[0]?.id || ''} courses={courses} onUploadComplete={handleUploadComplete} onCancel={() => setShowUploadModal(false)}/>) : (<div className="text-center py-8">
            <BookOpen className="w-12 h-12 text-gray-300 mx-auto mb-4"/>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No courses yet</h3>
            <p className="text-gray-500 mb-4">
              Create a course first before uploading materials.
            </p>
            <Link href="/courses/new">
              <Button className="gap-2">
                <Plus className="w-4 h-4"/>
                Create Course
              </Button>
            </Link>
          </div>)}
      </Modal>

      <Modal isOpen={showAnalyzeModal} onClose={() => setShowAnalyzeModal(false)} title="Analyze Syllabus with AI" size="xl">
        {courses.length > 0 ? (<SyllabusAnalyzer courses={courses} onComplete={() => {
                setShowAnalyzeModal(false);
                fetchMaterials();
            }}/>) : (<div className="text-center py-8">
            <BookOpen className="w-12 h-12 text-gray-300 mx-auto mb-4"/>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No courses yet</h3>
            <p className="text-gray-500 mb-4">
              Create a course first before analyzing syllabi.
            </p>
            <Link href="/courses/new">
              <Button className="gap-2">
                <Plus className="w-4 h-4"/>
                Create Course
              </Button>
            </Link>
          </div>)}
      </Modal>

      <MaterialAnalysisModal isOpen={showMaterialAnalysisModal} onClose={() => {
            setShowMaterialAnalysisModal(false);
            setSelectedMaterial(null);
            setAnalysisResults(null);
        }} materialTitle={selectedMaterial?.title || ''} materialId={selectedMaterial?.id} analysisResults={analysisResults} isAnalyzing={isAnalyzing} onReanalyze={() => {
            if (selectedMaterial) {
                setIsAnalyzing(true);
                setAnalysisResults(null);
                fetch('/api/materials/analyze-material', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ materialId: selectedMaterial.id })
                })
                    .then(res => res.json())
                    .then(data => {
                    if (data.success) {
                        setAnalysisResults(data);
                    }
                    else {
                        throw new Error(data.error || 'Re-analysis failed');
                    }
                })
                    .catch(error => {
                    console.error('Error re-analyzing:', error);
                    alert(`Failed to re-analyze: ${error.message}`);
                })
                    .finally(() => setIsAnalyzing(false));
            }
        }}/>
    </div>);
}
