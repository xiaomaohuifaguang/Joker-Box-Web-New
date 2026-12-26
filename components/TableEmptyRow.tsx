import type { ReactNode } from "react";
import { Inbox } from "lucide-react";
import { TableCell, TableRow } from "@/components/ui/table";

// 表格空状态（方案 B · 轻盈浮岛）：虚线圆形图标徽标 + 留白层级，有下一步时给出操作按钮。
export function TableEmptyRow({
  colSpan,
  title,
  description,
  action,
}: {
  colSpan: number;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <TableRow className="hover:bg-transparent">
      <TableCell colSpan={colSpan} className="whitespace-normal py-12 text-center">
        <div className="flex flex-col items-center gap-2.5">
          <span className="flex size-10 items-center justify-center rounded-full border border-dashed border-border bg-background text-muted-foreground">
            <Inbox className="size-4.5" aria-hidden="true" />
          </span>
          <div className="space-y-0.5">
            <p className="text-sm font-medium text-foreground">{title}</p>
            {description && (
              <p className="text-xs text-muted-foreground">{description}</p>
            )}
          </div>
          {action && <div className="mt-1">{action}</div>}
        </div>
      </TableCell>
    </TableRow>
  );
}
