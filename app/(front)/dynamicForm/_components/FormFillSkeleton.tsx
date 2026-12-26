import { Container } from "@/components/Container";
import { Skeleton } from "@/components/ui/skeleton";

// 方案 A · 雅致表单纸加载骨架：与真实居中纸面结构同构，避免加载完跳动。
export function FormFillSkeleton() {
  return (
    <Container className="flex-1 py-8 md:py-10">
      <div className="mx-auto w-full max-w-4xl overflow-hidden rounded-2xl border border-border/65 bg-surface shadow-sm">
        <div className="space-y-3 border-b border-border/60 bg-background/40 px-6 py-7 sm:px-8">
          <div className="flex gap-2">
            <Skeleton className="h-5 w-14 rounded-full" />
            <Skeleton className="h-5 w-20 rounded-full" />
          </div>
          <Skeleton className="h-9 w-72 max-w-full rounded-lg" />
          <Skeleton className="h-4 w-full max-w-lg rounded" />
        </div>
        <div className="grid grid-cols-1 gap-5 p-6 sm:grid-cols-2 sm:p-8">
          <Skeleton className="h-16 w-full rounded-xl" />
          <Skeleton className="h-16 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl sm:col-span-2" />
          <Skeleton className="h-16 w-full rounded-xl" />
          <Skeleton className="h-16 w-full rounded-xl" />
        </div>
        <div className="flex items-center justify-between border-t border-border/60 px-6 py-3.5 sm:px-8">
          <Skeleton className="h-4 w-28 rounded" />
          <div className="flex gap-2">
            <Skeleton className="h-9 w-16 rounded-full" />
            <Skeleton className="h-9 w-24 rounded-full" />
          </div>
        </div>
      </div>
    </Container>
  );
}
