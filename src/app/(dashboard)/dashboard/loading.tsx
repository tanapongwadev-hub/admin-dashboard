import { Skeleton } from "@/components/ui/skeleton";

// Mirrors the dashboard header, KPI row, watchlist, charts, and recent documents.
export default function Loading() {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div>
          <Skeleton className="h-7 w-40" />
          <Skeleton className="mt-2 h-4 w-80" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Skeleton className="h-9 w-48 rounded-md" />
          <Skeleton className="h-9 w-24 rounded-md" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 min-[23rem]:grid-cols-2 sm:gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-[132px] rounded-xl" />
        ))}
      </div>

      <div className="@container">
        <div className="grid grid-cols-1 gap-5 @min-[38rem]:grid-cols-2 @min-[62rem]:grid-cols-3">
          <Skeleton className="h-[196px] rounded-xl @min-[38rem]:col-span-2 @min-[62rem]:col-span-3" />
          <Skeleton className="h-[420px] rounded-xl @min-[38rem]:col-span-2" />
          <Skeleton className="h-[420px] rounded-xl" />
          <Skeleton className="h-[300px] rounded-xl @min-[38rem]:col-span-2 @min-[62rem]:col-span-3" />
        </div>
      </div>
    </div>
  );
}
