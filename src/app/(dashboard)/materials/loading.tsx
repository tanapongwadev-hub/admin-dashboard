import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="@container mx-auto flex w-full max-w-[1120px] flex-col gap-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <Skeleton className="h-8 w-52" />
          <Skeleton className="mt-2 h-4 w-72" />
        </div>
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-9 w-28 rounded-md" />
          <Skeleton className="h-9 w-28 rounded-md" />
          <Skeleton className="h-9 w-36 rounded-md" />
        </div>
      </div>

      <div className="grid gap-4 @4xl:grid-cols-12">
        <Skeleton className="h-72 rounded-xl @4xl:col-span-6 @4xl:row-span-2" />
        <Skeleton className="h-32 rounded-xl @4xl:col-span-3" />
        <Skeleton className="h-32 rounded-xl @4xl:col-span-3" />
        <Skeleton className="h-32 rounded-xl @4xl:col-span-3" />
        <Skeleton className="h-32 rounded-xl @4xl:col-span-3" />
        <Skeleton className="h-[420px] rounded-xl @4xl:col-span-7" />
        <Skeleton className="h-[420px] rounded-xl @4xl:col-span-5" />
      </div>
    </div>
  );
}
