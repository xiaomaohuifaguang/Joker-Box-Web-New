"use client";

import { useEffect, useState } from "react";
import { format } from "date-fns";
import { CalendarIcon, Megaphone } from "lucide-react";
import { toast } from "sonner";
import { ObsidianDialogContent } from "@/components/console/ObsidianDialog";
import {
  addSysPrompt,
  getSysPromptInfo,
  updateSysPrompt,
} from "@/lib/api/systemPrompt";
import { notifyApiError } from "@/lib/api";
import type { SystemPrompt } from "@/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";

const EMPTY = { prompt: "", deadTime: "" };

// 新增 / 编辑系统提示（全局公告）。editing 非 null 时为编辑。
// prompt + deadTime 均必填；deadTime 内部存 "yyyy-MM-dd HH:mm"（Calendar 选日期 + time Input 选时分），提交时补 ":00" 秒。
export function SystemPromptFormDialog({
  open,
  onOpenChange,
  editing,
  onSuccess,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: SystemPrompt | null;
  onSuccess: () => void;
}) {
  const isEdit = !!editing;
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [infoLoading, setInfoLoading] = useState(false);
  const [infoError, setInfoError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  // 每次打开/切换编辑行时重置状态（render 期内条件 setState，避免 effect 内同步 setState）。
  const editingId = editing?.id ?? null;
  const [prev, setPrev] = useState<{ open: boolean; id: number | null }>({
    open: false,
    id: null,
  });
  if (prev.open !== open || prev.id !== editingId) {
    setPrev({ open, id: editingId });
    if (open) {
      setPickerOpen(false);
      setForm(EMPTY);
      setInfoLoading(!!editing);
      setInfoError(false);
    }
  }

  // 编辑时调用 GET /systemPrompt/info?id= 拉取最新详情回填。
  useEffect(() => {
    if (!open || editingId == null) return;
    let cancelled = false;
    getSysPromptInfo(editingId)
      .then((d) => {
        if (!cancelled) {
          setForm({
            prompt: d.prompt ?? "",
            // "yyyy-MM-dd HH:mm:ss" 截到分钟匹配日期+时间选择器。
            deadTime: (d.deadTime ?? "").slice(0, 16),
          });
        }
      })
      .catch((err) => {
        if (!cancelled) {
          notifyApiError(err, "加载系统提示详情失败");
          setInfoError(true);
        }
      })
      .finally(() => {
        if (!cancelled) setInfoLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, editingId, reloadKey]);

  const deadDate = form.deadTime
    ? new Date(form.deadTime.replace(" ", "T"))
    : undefined;

  async function submit() {
    if (!form.prompt.trim()) {
      toast.error("请输入提示消息");
      return;
    }
    if (!form.deadTime) {
      toast.error("请选择截止时间");
      return;
    }
    const deadTime =
      form.deadTime.length === 16 ? `${form.deadTime}:00` : form.deadTime;
    setBusy(true);
    try {
      const payload = {
        prompt: form.prompt.trim(),
        deadTime,
      };
      if (editing) {
        await updateSysPrompt({ id: editing.id, ...payload });
        toast.success("已保存");
      } else {
        await addSysPrompt(payload);
        toast.success("已新增");
      }
      onOpenChange(false);
      onSuccess();
    } catch (err) {
      notifyApiError(err, "操作失败");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <ObsidianDialogContent
        icon={Megaphone}
        title={editing ? "编辑系统提示" : "新增系统提示"}
        description={
          editing
            ? "修改全局公告的内容或截止生效时间。"
            : "发布一条全局公告，到达截止时间后失效。"
        }
        className="sm:max-w-2xl"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
              取消
            </Button>
            <Button
              size="sm"
              onClick={submit}
              disabled={busy || (isEdit && (infoLoading || infoError))}
            >
              {busy ? "保存中…" : "保存"}
            </Button>
          </>
        }
      >
        {isEdit && infoLoading ? (
          <div className="flex flex-col gap-4">
            <Skeleton className="h-40 w-full" />
            <Skeleton className="h-9 w-56" />
          </div>
        ) : isEdit && infoError ? (
          <div className="flex flex-col items-center gap-3 py-6">
            <p className="text-sm text-muted-foreground">加载系统提示详情失败</p>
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
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label className="text-sm text-muted-foreground">提示消息 *</Label>
            <Textarea
              value={form.prompt}
              onChange={(e) =>
                setForm((f) => ({ ...f, prompt: e.target.value }))
              }
              placeholder="公告内容"
              className="field-sizing-fixed h-40 resize-y"
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label className="text-sm text-muted-foreground">截止时间 *</Label>
            {/* Popover + Calendar + time Input（同 DateRangeControl 模式）。
                Calendar 无滚轮需求，不踩 Dialog 内 Popover 滚轮被挡的坑。 */}
            <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-56 justify-start font-normal",
                    !form.deadTime && "text-muted-foreground",
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4 shrink-0" />
                  <span className="truncate">
                    {form.deadTime || "选择截止时间"}
                  </span>
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={deadDate}
                  onSelect={(d) => {
                    if (!d) return;
                    const base = format(d, "yyyy-MM-dd");
                    // 保留已输入的时间：Calendar onSelect 给的是当日 0 点 Date。
                    const keep =
                      (form.deadTime.includes(" ")
                        ? form.deadTime.split(" ")[1]
                        : "") || "00:00";
                    setForm((f) => ({ ...f, deadTime: `${base} ${keep}` }));
                  }}
                />
                <div className="border-t p-2">
                  <Input
                    type="time"
                    value={
                      form.deadTime.includes(" ")
                        ? form.deadTime.split(" ")[1]
                        : ""
                    }
                    onChange={(e) => {
                      const base = form.deadTime
                        ? form.deadTime.split(" ")[0]
                        : format(new Date(), "yyyy-MM-dd");
                      setForm((f) => ({
                        ...f,
                        deadTime: `${base} ${e.target.value}`,
                      }));
                    }}
                    className="bg-background text-foreground dark:[color-scheme:dark]"
                  />
                </div>
              </PopoverContent>
            </Popover>
          </div>
        </div>
        )}
      </ObsidianDialogContent>
    </Dialog>
  );
}
