"use client";

import { useEffect, useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { toast } from "sonner";
import { addOrg, getOrgInfo, updateOrg } from "@/lib/api/org";
import { notifyApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Building2 } from "lucide-react";
import { ObsidianDialogContent } from "@/components/console/ObsidianDialog";
import { Dialog } from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import type { Org, OrgTree } from "@/types";

const schema = z.object({
  parentId: z.number(),
  name: z.string().min(1, "请输入机构名称"),
});
type FormValues = z.infer<typeof schema>;

// 扁平化机构树为 Select 选项（全角空格缩进表示层级）。
function flatten(
  nodes: OrgTree[],
  depth = 0,
  acc: { id: number; label: string }[] = [],
): { id: number; label: string }[] {
  for (const n of nodes) {
    acc.push({ id: n.id, label: `${"　".repeat(depth)}${n.name}` });
    if (n.children?.length) flatten(n.children, depth + 1, acc);
  }
  return acc;
}

// 新增 / 编辑机构。editing 非 null 时为编辑。
export function OrgFormDialog({
  open,
  onOpenChange,
  tree,
  editing,
  defaultParentId,
  onSuccess,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tree: OrgTree[];
  editing: Org | null;
  defaultParentId: number;
  onSuccess: () => void;
}) {
  const isEdit = !!editing;
  const editingId = editing?.id ?? null;
  const options = useMemo(() => flatten(tree), [tree]);
  const [infoLoading, setInfoLoading] = useState(false);
  const [infoError, setInfoError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { parentId: -1, name: "" },
  });

  // 打开/切换编辑行时重置加载态（render 期内条件 setState，避免 effect 内同步 setState）。
  const [prev, setPrev] = useState<{ open: boolean; id: number | null }>({
    open: false,
    id: null,
  });
  if (prev.open !== open || prev.id !== editingId) {
    setPrev({ open, id: editingId });
    if (open) {
      setInfoLoading(!!editing);
      setInfoError(false);
    }
  }

  // 打开时回填：编辑调用 GET /org/info?id= 拉最新详情，新增用 defaultParentId。
  useEffect(() => {
    if (!open) return;
    if (editingId == null) {
      form.reset({ parentId: defaultParentId ?? -1, name: "" });
      return;
    }
    let cancelled = false;
    form.reset({ parentId: -1, name: "" });
    getOrgInfo(editingId)
      .then((d) => {
        if (!cancelled) {
          form.reset({ parentId: d.parentId ?? -1, name: d.name ?? "" });
        }
      })
      .catch((err) => {
        if (!cancelled) {
          notifyApiError(err, "加载机构详情失败");
          setInfoError(true);
        }
      })
      .finally(() => {
        if (!cancelled) setInfoLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, editingId, defaultParentId, form, reloadKey]);

  async function onSubmit(values: FormValues) {
    try {
      if (isEdit && editing) {
        await updateOrg({
          id: editing.id,
          parentId: values.parentId,
          name: values.name,
        });
        toast.success("已修改");
      } else {
        await addOrg({ parentId: values.parentId, name: values.name });
        toast.success("已新增");
      }
      onOpenChange(false);
      onSuccess();
    } catch (err) {
      notifyApiError(err, "操作失败");
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <ObsidianDialogContent
        icon={Building2}
        title={isEdit ? "编辑机构" : "新增机构"}
        description={isEdit ? "修改机构信息。" : "新建一个机构。"}
        className="sm:max-w-md"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              取消
            </Button>
            <Button
              type="submit"
              form="org-form"
              size="sm"
              disabled={form.formState.isSubmitting || (isEdit && (infoLoading || infoError))}
            >
              {form.formState.isSubmitting ? "提交中…" : "保存"}
            </Button>
          </>
        }
      >
        {isEdit && infoLoading ? (
          <div className="flex flex-col gap-4">
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
          </div>
        ) : isEdit && infoError ? (
          <div className="flex flex-col items-center gap-3 py-6">
            <p className="text-sm text-muted-foreground">加载机构详情失败</p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setInfoError(false);
                setInfoLoading(true);
                setReloadKey((k) => k + 1);
              }}
            >
              重试
            </Button>
          </div>
        ) : (
        <Form {...form}>
          <form
            id="org-form"
            onSubmit={form.handleSubmit(onSubmit)}
            className="flex flex-col gap-4"
          >
            <FormField
              control={form.control}
              name="parentId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>父级机构</FormLabel>
                  <Select
                    value={String(field.value)}
                    onValueChange={(v) => field.onChange(Number(v))}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="选择父级" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent position="popper">
                      <SelectItem value="-1">（顶级）</SelectItem>
                      {options
                        .filter(
                          (o) =>
                            o.id !== -1 &&
                            !(isEdit && editing && o.id === editing.id),
                        )
                        .map((o) => (
                          <SelectItem key={o.id} value={String(o.id)}>
                            {o.label}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>机构名称</FormLabel>
                  <FormControl>
                    <Input placeholder="机构名称" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </form>
        </Form>
        )}
      </ObsidianDialogContent>
    </Dialog>
  );
}
