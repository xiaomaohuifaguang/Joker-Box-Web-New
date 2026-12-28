"use client";

import { useState } from "react";
import { ChevronDown, SlidersHorizontal, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { TableSelector } from "./TableSelector";

export interface CodeGenFormState {
  tableName: string;
  serviceModule: string;
  basePackage: string;
  domainName: string;
  includeTests: boolean;
  includeFrontend: boolean;
}

interface GeneratePanelProps {
  form: CodeGenFormState;
  onFormChange: (patch: Partial<CodeGenFormState>) => void;
  onGenerate: () => void;
  loading: boolean;
  canGenerate?: boolean;
}

// 独立生成器配置面板（位于工作区上方，可由顶栏一键隐藏以释放目录树与预览空间）。
export function GeneratePanel({
  form,
  onFormChange,
  onGenerate,
  loading,
  canGenerate = true,
}: GeneratePanelProps) {
  const [optionsOpen, setOptionsOpen] = useState(false);

  const hasCustomOptions = Boolean(
    form.serviceModule.trim() ||
      form.basePackage.trim() ||
      form.domainName.trim() ||
      !form.includeTests ||
      !form.includeFrontend,
  );

  return (
    <form
      className="flex flex-col gap-3 rounded-lg border bg-card p-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!canGenerate) return;
        onGenerate();
      }}
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
        <div className="min-w-0 flex-1">
          <TableSelector
            value={form.tableName}
            onChange={(tableName) => onFormChange({ tableName })}
            disabled={loading}
          />
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9 gap-1.5 text-xs"
            onClick={() => setOptionsOpen((v) => !v)}
          >
            <SlidersHorizontal className="size-3.5" />
            生成选项
            {hasCustomOptions && (
              <span className="size-1.5 rounded-full bg-primary" />
            )}
            <ChevronDown
              className={cn(
                "size-3.5 transition-transform",
                optionsOpen && "rotate-180",
              )}
            />
          </Button>
          {canGenerate && (
            <Button
              type="submit"
              size="sm"
              className="h-9 gap-1.5 px-4"
              disabled={loading || !form.tableName.trim()}
            >
              {loading ? <Spinner /> : <Sparkles className="size-3.5" />}
              生成代码
            </Button>
          )}
        </div>
      </div>

      <Collapsible open={optionsOpen} onOpenChange={setOptionsOpen}>
        <CollapsibleTrigger className="sr-only">切换生成选项</CollapsibleTrigger>
        <CollapsibleContent className="flex flex-col gap-3 rounded-md border bg-muted/30 p-3">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="codegen-module" className="text-xs">
                服务模块
              </Label>
              <Input
                id="codegen-module"
                value={form.serviceModule}
                onChange={(e) =>
                  onFormChange({ serviceModule: e.target.value })
                }
                placeholder="cat-service-simple"
                disabled={loading}
                className="h-8 font-mono text-xs"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="codegen-base-pkg" className="text-xs">
                根包名
              </Label>
              <Input
                id="codegen-base-pkg"
                value={form.basePackage}
                onChange={(e) =>
                  onFormChange({ basePackage: e.target.value })
                }
                placeholder="com.cat.simple"
                disabled={loading}
                className="h-8 font-mono text-xs"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="codegen-domain" className="text-xs">
                业务域子包名
              </Label>
              <Input
                id="codegen-domain"
                value={form.domainName}
                onChange={(e) => onFormChange({ domainName: e.target.value })}
                placeholder="留空按表名自动推导"
                disabled={loading}
                className="h-8 font-mono text-xs"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t pt-2.5">
            <div className="flex items-center gap-2">
              <Switch
                id="codegen-tests"
                size="sm"
                checked={form.includeTests}
                onCheckedChange={(checked) =>
                  onFormChange({ includeTests: checked })
                }
                disabled={loading}
              />
              <Label
                htmlFor="codegen-tests"
                className="cursor-pointer text-xs font-normal"
              >
                生成单元测试骨架
              </Label>
            </div>
            <div className="flex items-center gap-2">
              <Switch
                id="codegen-frontend"
                size="sm"
                checked={form.includeFrontend}
                onCheckedChange={(checked) =>
                  onFormChange({ includeFrontend: checked })
                }
                disabled={loading}
              />
              <Label
                htmlFor="codegen-frontend"
                className="cursor-pointer text-xs font-normal"
              >
                包含前端模板
              </Label>
            </div>
          </div>
        </CollapsibleContent>
      </Collapsible>
    </form>
  );
}
