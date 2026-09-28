import { cn } from '@/lib/utils';
interface SkeletonProps {
    className?: string;
    style?: React.CSSProperties;
}
export function Skeleton({ className, style }: SkeletonProps) {
    return (<div style={style} className={cn('animate-pulse rounded-md bg-gray-200', className)}/>);
}
export function CardSkeleton() {
    return (<div className="bg-white rounded-xl border p-4 space-y-3">
      <div className="flex items-center gap-3">
        <Skeleton className="h-10 w-10 rounded-lg"/>
        <div className="space-y-2 flex-1">
          <Skeleton className="h-4 w-3/4"/>
          <Skeleton className="h-3 w-1/2"/>
        </div>
      </div>
      <Skeleton className="h-3 w-full"/>
      <Skeleton className="h-3 w-2/3"/>
    </div>);
}
export function ListItemSkeleton() {
    return (<div className="flex items-center gap-4 p-4 border-b">
      <Skeleton className="h-5 w-5 rounded"/>
      <div className="flex-1 space-y-2">
        <Skeleton className="h-4 w-1/3"/>
        <Skeleton className="h-3 w-1/2"/>
      </div>
      <Skeleton className="h-8 w-20 rounded-lg"/>
    </div>);
}
export function TableRowSkeleton({ columns = 4 }: {
    columns?: number;
}) {
    return (<tr>
      {Array.from({ length: columns }).map((_, i) => (<td key={i} className="px-4 py-3">
          <Skeleton className="h-4 w-full"/>
        </td>))}
    </tr>);
}
export function StatCardSkeleton() {
    return (<div className="bg-white rounded-xl border p-4">
      <div className="flex items-center gap-3">
        <Skeleton className="h-10 w-10 rounded-lg"/>
        <div className="space-y-2">
          <Skeleton className="h-6 w-12"/>
          <Skeleton className="h-3 w-24"/>
        </div>
      </div>
    </div>);
}
export function AssignmentCardSkeleton() {
    return (<div className="bg-white rounded-xl border p-4 space-y-3">
      <div className="flex items-start justify-between">
        <div className="space-y-2 flex-1">
          <div className="flex items-center gap-2">
            <Skeleton className="h-5 w-16 rounded-full"/>
            <Skeleton className="h-5 w-20 rounded-full"/>
          </div>
          <Skeleton className="h-5 w-3/4"/>
          <Skeleton className="h-4 w-1/2"/>
        </div>
        <Skeleton className="h-8 w-8 rounded-lg"/>
      </div>
      <div className="flex items-center gap-4">
        <Skeleton className="h-4 w-24"/>
        <Skeleton className="h-4 w-20"/>
      </div>
    </div>);
}
export function CourseCardSkeleton() {
    return (<div className="bg-white rounded-xl border p-5 space-y-4">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <Skeleton className="h-12 w-12 rounded-lg"/>
          <div className="space-y-2">
            <Skeleton className="h-5 w-32"/>
            <Skeleton className="h-4 w-24"/>
          </div>
        </div>
        <Skeleton className="h-8 w-8 rounded-lg"/>
      </div>
      <Skeleton className="h-4 w-full"/>
      <div className="flex items-center gap-4">
        <Skeleton className="h-4 w-20"/>
        <Skeleton className="h-4 w-20"/>
      </div>
    </div>);
}
export function MaterialCardSkeleton() {
    return (<div className="bg-white rounded-xl border p-4">
      <div className="flex items-start gap-3">
        <Skeleton className="h-10 w-10 rounded-lg"/>
        <div className="flex-1 space-y-2">
          <Skeleton className="h-5 w-3/4"/>
          <div className="flex items-center gap-2">
            <Skeleton className="h-4 w-16 rounded-full"/>
            <Skeleton className="h-4 w-20"/>
          </div>
          <Skeleton className="h-3 w-full"/>
          <Skeleton className="h-3 w-2/3"/>
        </div>
      </div>
    </div>);
}
export function NotificationSkeleton() {
    return (<div className="p-3 border-b">
      <div className="flex gap-3">
        <Skeleton className="h-8 w-8 rounded-full"/>
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-3/4"/>
          <Skeleton className="h-3 w-full"/>
          <Skeleton className="h-3 w-16"/>
        </div>
      </div>
    </div>);
}
export function ChartSkeleton() {
    return (<div className="bg-white rounded-xl border p-6 space-y-4">
      <Skeleton className="h-5 w-40"/>
      <div className="h-48 flex items-end gap-1">
        {Array.from({ length: 14 }).map((_, i) => (<Skeleton key={i} className="flex-1" style={{ height: `${Math.random() * 80 + 20}%` }}/>))}
      </div>
    </div>);
}
export function FormSkeleton() {
    return (<div className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-4 w-20"/>
        <Skeleton className="h-10 w-full rounded-lg"/>
      </div>
      <div className="space-y-2">
        <Skeleton className="h-4 w-24"/>
        <Skeleton className="h-10 w-full rounded-lg"/>
      </div>
      <div className="space-y-2">
        <Skeleton className="h-4 w-28"/>
        <Skeleton className="h-24 w-full rounded-lg"/>
      </div>
      <div className="flex justify-end gap-3">
        <Skeleton className="h-10 w-24 rounded-lg"/>
        <Skeleton className="h-10 w-24 rounded-lg"/>
      </div>
    </div>);
}
export function DashboardSkeleton() {
    return (<div className="space-y-8">

      <div className="space-y-2">
        <Skeleton className="h-8 w-64"/>
        <Skeleton className="h-4 w-96"/>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (<StatCardSkeleton key={i}/>))}
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white rounded-xl border">
          <div className="p-4 border-b flex justify-between">
            <Skeleton className="h-5 w-40"/>
            <Skeleton className="h-4 w-20"/>
          </div>
          <div className="divide-y">
            {Array.from({ length: 5 }).map((_, i) => (<ListItemSkeleton key={i}/>))}
          </div>
        </div>
        <div className="space-y-6">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      </div>
    </div>);
}
export function AssignmentsPageSkeleton() {
    return (<div className="space-y-6">

      <div className="flex justify-between items-center">
        <div className="space-y-2">
          <Skeleton className="h-8 w-48"/>
          <Skeleton className="h-4 w-32"/>
        </div>
        <Skeleton className="h-10 w-32 rounded-lg"/>
      </div>

      <div className="flex gap-4">
        <Skeleton className="h-10 flex-1 max-w-md rounded-lg"/>
        <Skeleton className="h-10 w-24 rounded-lg"/>
        <Skeleton className="h-10 w-24 rounded-lg"/>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (<AssignmentCardSkeleton key={i}/>))}
      </div>
    </div>);
}
export function CoursesPageSkeleton() {
    return (<div className="space-y-6">

      <div className="flex justify-between items-center">
        <div className="space-y-2">
          <Skeleton className="h-8 w-40"/>
          <Skeleton className="h-4 w-48"/>
        </div>
        <Skeleton className="h-10 w-32 rounded-lg"/>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {Array.from({ length: 6 }).map((_, i) => (<CourseCardSkeleton key={i}/>))}
      </div>
    </div>);
}
export function MaterialsPageSkeleton() {
    return (<div className="space-y-6">

      <div className="flex justify-between items-center">
        <div className="space-y-2">
          <Skeleton className="h-8 w-40"/>
          <Skeleton className="h-4 w-32"/>
        </div>
        <Skeleton className="h-10 w-28 rounded-lg"/>
      </div>

      <div className="flex gap-4">
        <Skeleton className="h-10 flex-1 max-w-md rounded-lg"/>
        <Skeleton className="h-10 w-24 rounded-lg"/>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (<MaterialCardSkeleton key={i}/>))}
      </div>
    </div>);
}
