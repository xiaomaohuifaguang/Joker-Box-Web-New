"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, ChevronLeft, ChevronRight, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import type { NextTaskCandidate, NextUserTaskInfo } from "@/types";

function candidateLabel(u: NextTaskCandidate): string {
  return u.nickname || u.username || `#${u.id}`;
}

// 下一用户任务候选人选择（prev_choose「上一节点指定」）。
// 仅渲染需处理人预先选人的节点（chooseRequired === true 且有 candidateUsers）；其它策略后端不返回候选人、不展示。
// 每个节点一个「选择器」：触发器 + 内联绝对定位下拉面板（不 portal——portal 面板易被遮挡/截获点击，且宽度对齐要靠 trigger-width 变量）。
//   chooseMultiple !== true 单选（点选即关、再选替换；点已选=取消）；chooseMultiple === true 多选（面板常开切换）。面板带搜索过滤。
// 值=Record<nodeId, number[]>（选中人员 id 集合）：单选集合大小 1，多选 ≥1。提交时装进 nodeCandidateUsersChoose。

// 可渲染选人框的下一任务（chooseSelectable ?? chooseRequired === true 且有候选人可选）。
export function selectableChooseInfos(
  infos?: NextUserTaskInfo[],
): NextUserTaskInfo[] {
  return (infos ?? []).filter(
    (i) =>
      (i.chooseSelectable ?? i.chooseRequired) === true &&
      (i.candidateUsers?.length ?? 0) > 0,
  );
}

// 过滤提交时非空的选择映射（union 模式下允许不选直接过，省略空数组避免无意义传输）。
export function compactChooseMap(
  value: Record<string, number[]>,
): Record<string, number[]> | undefined {
  const entries = Object.entries(value).filter(([, ids]) => ids.length > 0);
  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
}

// 校验：仅对 chooseRequired === true 的节点强拦至少选 1 人。返回缺失的节点名列表（空=通过）。
export function missingChooseNodes(
  infos: NextUserTaskInfo[] | undefined,
  value: Record<string, number[]>,
): string[] {
  return (infos ?? [])
    .filter((i) => i.chooseRequired === true && (i.candidateUsers?.length ?? 0) > 0)
    .filter((i) => (value[i.nodeId ?? ""]?.length ?? 0) === 0)
    .map((i) => i.nodeName ?? i.nodeId ?? "未命名节点");
}

// 候选人列表（选择器形式）。columns：1=窄栏单列 / 2=居中卡双列 / 4=宽屏四列。
export function NextTaskCandidatePicker({
  infos,
  value,
  disabled,
  columns = 4,
  className,
  onChange,
}: {
  /** 可能的下一用户任务（内部过滤出需选人的 prev_choose 节点） */
  infos?: NextUserTaskInfo[];
  /** 当前选择：nodeId -> 选中人员 id 集合 */
  value: Record<string, number[]>;
  disabled?: boolean;
  /** 网格列数（窄栏传 1，居中批办卡传 2，默认 4） */
  columns?: 1 | 2 | 4;
  className?: string;
  /** 某节点选择变化：ids=该节点最新选中 id 集合 */
  onChange: (nodeId: string, ids: number[]) => void;
}) {
  const list = selectableChooseInfos(infos);
  if (list.length === 0) return null;

  const gridCls =
    columns === 1
      ? "grid-cols-1"
      : columns === 2
        ? "grid-cols-1 sm:grid-cols-2"
        : "grid-cols-1 sm:grid-cols-2 xl:grid-cols-4";

  return (
    <div className={cn("mt-6 flex flex-col gap-3", className)}>
      <p className="text-xs font-medium text-muted-foreground">
        以下节点由你指定处理人
      </p>
      <div className={cn("grid gap-3", gridCls)}>
        {list.map((info) => (
          <NodeCandidateSelect
            key={info.nodeId ?? ""}
            info={info}
            selected={value[info.nodeId ?? ""] ?? []}
            disabled={disabled}
            onChange={(ids) => info.nodeId != null && onChange(info.nodeId, ids)}
          />
        ))}
      </div>
    </div>
  );
}

// 单个节点的候选人选择器：触发器 + 内联下拉（宽度=触发器宽度）。
// 交互对齐同上下文已验证可用的 MultiSelectControl：选项用 div role=button、pointerdown 外部收起、面板无 autoFocus。
function NodeCandidateSelect({
  info,
  selected,
  disabled,
  onChange,
}: {
  info: NextUserTaskInfo;
  selected: number[];
  disabled?: boolean;
  onChange: (ids: number[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const single = info.chooseMultiple !== true;
  const isSequential = !single && info.approvalMode === "sequential_countersign";
  const isUnion = !single && info.chooseMultiPolicy === "union";
  const isRequired = info.chooseRequired === true;
  const candidates = (info.candidateUsers ?? []).filter((u) => u.id != null);
  const candidateById = new Map(candidates.map((u) => [u.id!, u]));
  const accumulatedIds = isUnion ? (info.accumulatedCandidateUserIds ?? []) : [];
  const accumulatedSet = new Set(accumulatedIds);
  const accumulatedNames = accumulatedIds.map((id) => {
    const u = candidateById.get(id);
    return u ? candidateLabel(u) : `用户#${id}`;
  });

  // 点外部收起（pointerdown，与 MultiSelectControl 一致）。
  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function pick(id: number) {
    if (disabled || accumulatedSet.has(id)) return;
    if (single) {
      // 单选：点已选=取消，点未选=替换为仅此项，并关面板。
      onChange(selected.includes(id) ? [] : [id]);
      setOpen(false);
    } else {
      // 多选：切换，面板常开。
      onChange(
        selected.includes(id)
          ? selected.filter((x) => x !== id)
          : [...selected, id],
      );
    }
  }

  function move(index: number, delta: -1 | 1) {
    if (disabled) return;
    const target = index + delta;
    if (target < 0 || target >= selected.length) return;
    const next = [...selected];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    onChange(next);
  }

  const q = query.trim().toLowerCase();
  const filtered = q
    ? candidates.filter((u) =>
        (u.nickname || u.username || "").toLowerCase().includes(q),
      )
    : candidates;

  // 按 selected 自身顺序映射展示名，确保顺序会签严格保留用户选定与调序后的顺位。
  const selectedUsers = selected
    .map((id) => candidateById.get(id))
    .filter((u): u is NextTaskCandidate => u != null);
  const triggerText =
    selectedUsers.length > 0
      ? isSequential
        ? selectedUsers.map((u, idx) => `${idx + 1}. ${candidateLabel(u)}`).join(" → ")
        : selectedUsers.map(candidateLabel).join("、")
      : single
        ? "选择处理人"
        : isSequential
          ? "按顺位选择处理人（可多选）"
          : "选择处理人（可多选）";

  const subtitleText = single
    ? "选择 1 人"
    : isUnion
      ? `${isRequired ? "汇总并集 · 必选" : "汇总并集 · 可补充"}${isSequential ? "（按顺位）" : ""}`
      : isSequential
        ? "按顺位依次审批（可多选）"
        : "可多选";

  return (
    <div className="grid min-w-0 gap-1.5">
      <span className="truncate text-xs font-medium text-foreground">
        {info.nodeName ?? info.nodeId}
        <span className="ml-2 font-normal text-muted-foreground">
          {subtitleText}
        </span>
      </span>
      {isUnion && accumulatedNames.length > 0 && (
        <p className="rounded-lg border border-info/30 bg-info/8 px-2.5 py-1.5 text-[11px] leading-snug text-foreground">
          前序审批人已提名：<span className="font-medium">{accumulatedNames.join("、")}</span>
          （可继续补充）
        </p>
      )}
      {/* 相对容器：面板绝对定位在其中，宽度随触发器（填满所在网格格）。 */}
      <div ref={ref} className="relative w-full">
        <div
          role="button"
          tabIndex={disabled ? -1 : 0}
          aria-disabled={disabled}
          onClick={() => !disabled && setOpen((o) => !o)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              if (!disabled) setOpen((o) => !o);
            }
          }}
          className={cn(
            "flex h-9 w-full items-center justify-between rounded-xl border border-border/75 bg-background/85 px-3 text-xs font-normal transition-colors",
            "hover:border-brand/45 hover:bg-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            open && "border-brand/55 bg-surface ring-2 ring-brand/18",
            disabled && "cursor-not-allowed opacity-60",
          )}
        >
          <span
            className={cn(
              "truncate",
              selectedUsers.length === 0 ? "text-muted-foreground" : "text-foreground",
            )}
          >
            {triggerText}
          </span>
          <ChevronDown
            className={cn(
              "ml-2 h-4 w-4 shrink-0 text-muted-foreground transition-transform",
              open && "rotate-180",
            )}
          />
        </div>

        {open && (
          <div className="absolute top-full left-0 z-50 mt-1.5 w-full overflow-hidden rounded-xl border border-border/75 bg-popover shadow-md">
            <div className="border-b border-border/60 p-1.5">
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="搜索候选人..."
                className="h-8 rounded-lg border-0 bg-background/60 text-xs shadow-none focus-visible:ring-0"
              />
            </div>
            <div className="max-h-56 overflow-y-auto p-1">
              {filtered.length === 0 ? (
                <p className="py-4 text-center text-xs text-muted-foreground">
                  无匹配候选人
                </p>
              ) : (
                filtered.map((u) => {
                  const isAccumulated = accumulatedSet.has(u.id!);
                  const rank = selected.indexOf(u.id!);
                  const on = rank !== -1;
                  return (
                    // div role=button（对齐 MultiSelectControl，避开 button 嵌套/默认行为）。
                    <div
                      key={u.id}
                      role="button"
                      tabIndex={isAccumulated ? -1 : 0}
                      aria-disabled={isAccumulated}
                      onClick={() => pick(u.id!)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          pick(u.id!);
                        }
                      }}
                      className={cn(
                        "flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors",
                        isAccumulated
                          ? "cursor-not-allowed opacity-55"
                          : "cursor-pointer hover:bg-accent",
                        on && !isAccumulated && "bg-brand/12 font-medium text-foreground",
                      )}
                    >
                      {isSequential ? (
                        <span
                          className={cn(
                            "flex h-4 min-w-4 shrink-0 items-center justify-center rounded font-mono text-[10px] font-medium",
                            isAccumulated
                              ? "bg-muted text-muted-foreground"
                              : on
                                ? "bg-brand text-background"
                                : "border border-border text-transparent",
                          )}
                        >
                          {isAccumulated ? (
                            <Check className="size-2.5" />
                          ) : on ? (
                            rank + 1
                          ) : (
                            ""
                          )}
                        </span>
                      ) : (
                        <Check
                          className={cn(
                            "h-3.5 w-3.5 shrink-0 text-foreground",
                            on || isAccumulated ? "opacity-100" : "opacity-0",
                          )}
                        />
                      )}
                      <span className="min-w-0 flex-1 truncate">
                        {candidateLabel(u)}
                      </span>
                      {isAccumulated && (
                        <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                          已提名
                        </span>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

      {isSequential && selectedUsers.length > 0 && (
        <div className="flex flex-wrap items-center gap-1 pt-0.5">
          {selectedUsers.map((u, idx) => (
            <div key={u.id} className="inline-flex items-center gap-1">
              <span className="inline-flex items-center gap-1 rounded-lg border border-border/75 bg-background/80 px-1.5 py-0.5 text-[11px] text-foreground">
                <span className="inline-flex size-4 shrink-0 items-center justify-center rounded bg-brand/15 font-mono text-[10px] font-medium text-brand">
                  {idx + 1}
                </span>
                <span className="max-w-28 truncate">{candidateLabel(u)}</span>
                {!disabled && selectedUsers.length > 1 && (
                  <>
                    <button
                      type="button"
                      aria-label={`前移 ${candidateLabel(u)}`}
                      disabled={idx === 0}
                      onClick={() => move(idx, -1)}
                      className="text-muted-foreground hover:text-foreground disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      <ChevronLeft className="size-3" />
                    </button>
                    <button
                      type="button"
                      aria-label={`后移 ${candidateLabel(u)}`}
                      disabled={idx === selectedUsers.length - 1}
                      onClick={() => move(idx, 1)}
                      className="text-muted-foreground hover:text-foreground disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      <ChevronRight className="size-3" />
                    </button>
                  </>
                )}
                {!disabled && (
                  <button
                    type="button"
                    aria-label={`移除 ${candidateLabel(u)}`}
                    onClick={() => onChange(selected.filter((id) => id !== u.id))}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <X className="size-3" />
                  </button>
                )}
              </span>
              {idx < selectedUsers.length - 1 && (
                <span aria-hidden className="text-[11px] text-muted-foreground">
                  →
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
