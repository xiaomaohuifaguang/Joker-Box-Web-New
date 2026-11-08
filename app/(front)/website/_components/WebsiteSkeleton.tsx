import { Skeleton } from "@/components/ui/skeleton";

// 加载骨架：与真实布局同构（导航 + 分组卡片），加载完不跳动。
export function WebsiteSkeleton() {
  return (
    <div className="flex flex-col gap-4 md:flex-row md:gap-6">
      <div className="flex gap-2 overflow-hidden py-2 md:w-48 md:shrink-0 md:flex-col md:gap-1 md:py-0">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-8 w-20 shrink-0 rounded-md md:w-full" />
        ))}
      </div>
      <div className="min-w-0 flex-1">
        <Skeleton className="mb-3 h-6 w-32 rounded-md" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-lg" />
          ))}
        </div>
      </div>
    </div>
  );
}
