import { Skeleton } from '@/components/ui/skeleton';

export function RowsSkeleton() {
  return (
    <div className="flex flex-col gap-2">
      {Array.from({ length: 5 }).map((_, i) => (
        <Skeleton key={i} className="h-14 rounded-[14px]" />
      ))}
    </div>
  );
}
