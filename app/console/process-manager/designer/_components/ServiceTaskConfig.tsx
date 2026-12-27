"use client";

import { useEffect, useState } from "react";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { getDelegateExpressions } from "@/lib/api/process";
import type { SelectOption } from "@/types";
import type { ProcessFlowNode, ProcessNodeData } from "@/components/process-flow/nodes";
import { validationFieldHighlight } from "./ProcessValidationPanel";

// 服务任务（serviceTask）属性配置：delegateExpression 委托表达式（下拉，远程拉取）+ async 异步开关。
// 值入 node.data（delegateExpression=string / async=boolean），保存时随 rawData 入 rawData。
export function ServiceTaskConfig({
  node,
  readOnly,
  highlightField,
  onChange,
}: {
  node: ProcessFlowNode;
  readOnly: boolean;
  highlightField?: string | null;
  onChange: (patch: Partial<ProcessNodeData>) => void;
}) {
  const d = node.data;
  const delegateExpression = d.delegateExpression ?? "";
  const isAsync = d.async ?? false;

  const [options, setOptions] = useState<SelectOption[]>([]);
  const [loading, setLoading] = useState(true);

  // 委托表达式选项：挂载拉一次。
  useEffect(() => {
    let cancelled = false;
    getDelegateExpressions()
      .then((list) => !cancelled && setOptions(list))
      .catch(() => !cancelled && setOptions([]))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="flex flex-col gap-3">
      <div
        data-validation-field="delegateExpression"
        className={cn("grid gap-1.5", validationFieldHighlight(highlightField, "delegateExpression"))}
      >
        <Label className="text-xs text-muted-foreground">委托表达式</Label>
        <Select
          value={delegateExpression}
          onValueChange={(v) => onChange({ delegateExpression: v })}
          disabled={readOnly || loading}
        >
          <SelectTrigger className="h-8 w-full text-xs">
            <SelectValue placeholder={loading ? "加载中…" : "选择委托表达式"} />
          </SelectTrigger>
          <SelectContent position="popper">
            {options.map((o) => {
              const key = String(o.key ?? "");
              return (
                <SelectItem key={key} value={key} className="text-xs">
                  {o.value}
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
      </div>

      <div
        data-validation-field="async"
        className={cn(
          "flex items-center justify-between gap-2",
          validationFieldHighlight(highlightField, "async"),
        )}
      >
        <Label htmlFor="service-async" className="text-xs">异步开启</Label>
        <Switch
          id="service-async"
          checked={isAsync}
          disabled={readOnly}
          onCheckedChange={(c) => onChange({ async: c === true })}
        />
      </div>
    </div>
  );
}
