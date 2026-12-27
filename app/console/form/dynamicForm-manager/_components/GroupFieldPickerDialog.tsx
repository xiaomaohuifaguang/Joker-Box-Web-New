"use client";

import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useDynamicFormFieldTypes } from "@/hooks/useDynamicFormFieldTypes";
import type { DynamicFormFieldType, FieldTypeDescriptor } from "@/types";
import { filterFieldPalette } from "./fields/registry";
import { FieldTypeIcon } from "./FieldTypeMeta";

// 从未分组或分组标题「+ 添加字段」唤起：搜索并点选组件直接插入该目标容器。
export function GroupFieldPickerDialog({
  open,
  targetName,
  onClose,
  onPickBasic,
  onPickCustom,
}: {
  open: boolean;
  targetName: string;
  onClose: () => void;
  onPickBasic: (type: DynamicFormFieldType) => void;
  onPickCustom: (customType: string, descriptor: FieldTypeDescriptor) => void;
}) {
  const { customDescriptors } = useDynamicFormFieldTypes(open);
  const [search, setSearch] = useState("");

  const { basicGroups, customItems } = useMemo(
    () => filterFieldPalette(customDescriptors, search),
    [customDescriptors, search],
  );

  const hasAny = basicGroups.length > 0 || customItems.length > 0;

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) {
          setSearch("");
          onClose();
        }
      }}
    >
      <DialogContent className="flex max-h-[80vh] flex-col bg-surface sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-base">向「{targetName}」添加字段</DialogTitle>
        </DialogHeader>

        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="搜索字段或自定义组件"
            className="h-8 pl-8 pr-8 text-xs"
            autoFocus
          />
          {search && (
            <button
              type="button"
              aria-label="清空搜索"
              onClick={() => setSearch("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto py-1">
          {!hasAny ? (
            <p className="py-8 text-center text-xs text-muted-foreground">无匹配字段</p>
          ) : (
            <>
              {basicGroups.map(({ group, items }) => (
                <div key={group}>
                  <div className="mb-1.5 text-[11px] font-medium text-muted-foreground">{group}</div>
                  <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                    {items.map((m) => (
                      <button
                        key={m.type}
                        type="button"
                        onClick={() => {
                          onPickBasic(m.type);
                          setSearch("");
                        }}
                        className="group flex items-center gap-2 rounded-md border border-border/80 bg-background px-2.5 py-2 text-left text-xs text-foreground transition-colors hover:border-brand/60 hover:bg-brand/6"
                      >
                        <FieldTypeIcon
                          type={m.type}
                          className="text-muted-foreground group-hover:text-brand"
                        />
                        <span className="truncate">{m.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              {customItems.length > 0 && (
                <div>
                  <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                    <span>自定义</span>
                    <span className="size-1.5 rounded-full bg-brand" aria-hidden />
                  </div>
                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    {customItems.map((d) => {
                      const ct = d.customType!;
                      return (
                        <button
                          key={ct}
                          type="button"
                          onClick={() => {
                            onPickCustom(ct, d);
                            setSearch("");
                          }}
                          className="group flex items-center gap-2 rounded-md border border-border/80 bg-background px-2.5 py-2 text-left text-xs text-foreground transition-colors hover:border-brand/60 hover:bg-brand/6"
                        >
                          <FieldTypeIcon
                            type="CUSTOM"
                            customType={ct}
                            className="text-muted-foreground group-hover:text-brand"
                          />
                          <span className="truncate">{d.label || ct}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
