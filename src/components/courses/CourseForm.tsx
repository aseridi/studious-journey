'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Check } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { courseSchema, CourseInput, COURSE_COLORS, DAYS_OF_WEEK } from '@/lib/validations/course';
import { cn } from '@/lib/utils';
import type { Course } from '@/types/database';
interface CourseFormProps {
    course?: Course;
    onSuccess?: (course: Course) => void;
    onCancel?: () => void;
}
export function CourseForm({ course, onSuccess, onCancel }: CourseFormProps) {
    const router = useRouter();
    const isEditing = !!course;
    const [formData, setFormData] = useState<CourseInput>({
        name: course?.name || '',
        code: course?.code || '',
        professor: course?.professor || '',
        description: course?.description || '',
        color: course?.color || '#3B82F6',
        startDate: course?.start_date || '',
        endDate: course?.end_date || '',
        schedule: (course?.schedule as any) || { days: [], time: '' },
    });
    const [errors, setErrors] = useState<Partial<Record<keyof CourseInput, string>>>({});
    const [generalError, setGeneralError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        if (errors[name as keyof CourseInput]) {
            setErrors(prev => ({ ...prev, [name]: undefined }));
        }
        if (generalError)
            setGeneralError('');
    };
    const handleColorSelect = (color: string) => {
        setFormData(prev => ({ ...prev, color }));
    };
    const handleDayToggle = (day: string) => {
        setFormData(prev => {
            const currentDays = prev.schedule?.days || [];
            const newDays = currentDays.includes(day)
                ? currentDays.filter(d => d !== day)
                : [...currentDays, day];
            return {
                ...prev,
                schedule: { ...prev.schedule, days: newDays }
            };
        });
    };
    const handleTimeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData(prev => ({
            ...prev,
            schedule: { ...prev.schedule, time: e.target.value }
        }));
    };
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrors({});
        setGeneralError('');
        const result = courseSchema.safeParse(formData);
        if (!result.success) {
            const fieldErrors: Partial<Record<keyof CourseInput, string>> = {};
            result.error.errors.forEach(err => {
                const field = err.path[0] as keyof CourseInput;
                fieldErrors[field] = err.message;
            });
            setErrors(fieldErrors);
            return;
        }
        setIsLoading(true);
        try {
            const url = isEditing ? `/api/courses/${course.id}` : '/api/courses';
            const method = isEditing ? 'PUT' : 'POST';
            const response = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData),
            });
            const data = await response.json();
            if (!response.ok) {
                setGeneralError(data.error || 'Failed to save course');
                return;
            }
            if (onSuccess) {
                onSuccess(data.course);
            }
            else {
                router.push(`/courses/${data.course.id}`);
                router.refresh();
            }
        }
        catch (err) {
            setGeneralError('An unexpected error occurred. Please try again.');
        }
        finally {
            setIsLoading(false);
        }
    };
    return (<form onSubmit={handleSubmit} className="space-y-6">
      {generalError && (<div className="p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          {generalError}
        </div>)}

      <div className="space-y-4">
        <h3 className="text-sm font-medium text-gray-700">Basic Information</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input label="Course Name *" name="name" placeholder="e.g., Design and Analysis of Algorithms" value={formData.name} onChange={handleChange} error={errors.name} disabled={isLoading}/>

          <Input label="Course Code" name="code" placeholder="e.g., CSI403" value={formData.code} onChange={handleChange} error={errors.code} disabled={isLoading}/>
        </div>

        <Input label="Professor" name="professor" placeholder="e.g., Dr. Smith" value={formData.professor} onChange={handleChange} error={errors.professor} disabled={isLoading}/>

        <div className="space-y-1">
          <label className="block text-sm font-medium text-gray-700">
            Description
          </label>
          <textarea name="description" placeholder="Brief description of the course..." value={formData.description} onChange={handleChange} rows={3} disabled={isLoading} className={cn('w-full px-3 py-2 border rounded-lg text-sm', 'placeholder:text-gray-400', 'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent', 'disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-gray-50', errors.description && 'border-red-500')}/>
          {errors.description && (<p className="text-sm text-red-600">{errors.description}</p>)}
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="text-sm font-medium text-gray-700">Course Color</h3>
        <div className="flex flex-wrap gap-2">
          {COURSE_COLORS.map((color) => (<button key={color.value} type="button" onClick={() => handleColorSelect(color.value)} className={cn('w-8 h-8 rounded-full transition-all flex items-center justify-center', formData.color === color.value
                ? 'ring-2 ring-offset-2 ring-gray-400'
                : 'hover:scale-110')} style={{ backgroundColor: color.value }} title={color.name}>
              {formData.color === color.value && (<Check className="w-4 h-4 text-white"/>)}
            </button>))}
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="text-sm font-medium text-gray-700">Schedule (Optional)</h3>

        <div className="space-y-3">
          <div>
            <label className="block text-xs text-gray-500 mb-2">Days</label>
            <div className="flex flex-wrap gap-2">
              {DAYS_OF_WEEK.map((day) => (<button key={day} type="button" onClick={() => handleDayToggle(day)} disabled={isLoading} className={cn('px-3 py-1.5 text-sm rounded-lg border transition-colors', formData.schedule?.days?.includes(day)
                ? 'bg-blue-50 border-blue-300 text-blue-700'
                : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50')}>
                  {day.slice(0, 3)}
                </button>))}
            </div>
          </div>

          <Input label="Class Time" name="scheduleTime" type="time" value={formData.schedule?.time || ''} onChange={handleTimeChange} disabled={isLoading}/>
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="text-sm font-medium text-gray-700">Course Dates (Optional)</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input label="Start Date" name="startDate" type="date" value={formData.startDate} onChange={handleChange} disabled={isLoading}/>

          <Input label="End Date" name="endDate" type="date" value={formData.endDate} onChange={handleChange} disabled={isLoading}/>
        </div>
      </div>

      <div className="flex gap-3 pt-4 border-t">
        {onCancel && (<Button type="button" variant="outline" onClick={onCancel} disabled={isLoading}>
            Cancel
          </Button>)}
        <Button type="submit" isLoading={isLoading} className="flex-1 md:flex-none">
          {isEditing ? 'Save Changes' : 'Create Course'}
        </Button>
      </div>
    </form>);
}
