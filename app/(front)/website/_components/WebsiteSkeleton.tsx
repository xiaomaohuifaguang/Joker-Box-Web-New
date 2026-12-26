import { Skeleton } from "@/components/ui/skeleton";

// 加载骨架：与居中搜寻门户布局同构（胶囊筛选行 + 4 列卡片网格），加载完不跳动。
export function WebsiteSkeleton() {
  return (
    <div className="space-y-7">
      <div className="flex flex-wrap justify-center gap-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-8 w-20 rounded-full" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-36 w-full rounded-2xl" />
        ))}
      </div>
    </div>
  );
}
