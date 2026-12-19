"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type {
  DemoCompanyCardProps,
  DemoPurchaseCurrency,
  DemoPurchaseItemsProps,
  DemoRiskLevel,
} from "@/types";
import type { CustomFieldConfigProps } from "./types";

function CfgField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}

function parseNullableInt(v: string): number | null {
  if (v.trim() === "") return null;
  const n = Number(v);
  return Number.isInteger(n) ? n : null;
}

function parseNullableNum(v: string): number | null {
  if (v.trim() === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

const RISK_OPTIONS: { value: DemoRiskLevel; label: string }[] = [
  { value: "LOW", label: "低风险" },
  { value: "MEDIUM", label: "中风险" },
  { value: "HIGH", label: "高风险" },
];

// ---- 参考模板一：企业信用查询卡片（DEMO_COMPANY_CARD）配置面板 ----
export function DemoCompanyCardConfigPanel({ field, onChange }: CustomFieldConfigProps) {
  const p = (field.props ?? {}) as DemoCompanyCardProps;
  const patchProps = (next: Partial<DemoCompanyCardProps>) =>
    onChange({ props: { ...field.props, ...next } });
  const blocked = Array.isArray(p.blockRiskLevels) ? p.blockRiskLevels : [];

  function toggleBlockRisk(level: DemoRiskLevel, on: boolean) {
    const next = on
      ? Array.from(new Set([...blocked, level]))
      : blocked.filter((x) => x !== level);
    patchProps({ blockRiskLevels: next });
  }

  return (
    <>
      <Separator />
      <div className="text-xs font-medium text-muted-foreground">企业信用卡片配置（Demo）</div>

      <CfgField label="允许手动录入">
        <div className="flex items-center gap-2">
          <Switch
            checked={p.allowManualInput === true}
            onCheckedChange={(c) => patchProps({ allowManualInput: c })}
          />
          <span className="text-xs text-muted-foreground">
            {p.allowManualInput === true ? "支持手填未核验企业" : "必须从权威企业库核验选择"}
          </span>
        </div>
      </CfgField>

      <CfgField label="最低信用分准入门槛（0~100）">
        <Input
          type="number"
          min={0}
          max={100}
          value={p.minCreditScore ?? ""}
          onChange={(e) => patchProps({ minCreditScore: parseNullableInt(e.target.value) })}
          placeholder="不限"
          className="h-8"
        />
      </CfgField>

      <CfgField label="拦截的风险等级">
        <div className="flex flex-wrap gap-3 pt-0.5">
          {RISK_OPTIONS.map((opt) => (
            <label
              key={opt.value}
              className="flex cursor-pointer items-center gap-1.5 text-xs"
            >
              <Checkbox
                checked={blocked.includes(opt.value)}
                onCheckedChange={(c) => toggleBlockRisk(opt.value, c === true)}
              />
              {opt.label}
            </label>
          ))}
        </div>
      </CfgField>

      <CfgField label="展示风险 / 资质标签">
        <div className="flex items-center gap-2">
          <Switch
            checked={p.showRiskTags !== false}
            onCheckedChange={(c) => patchProps({ showRiskTags: c })}
          />
          <span className="text-xs text-muted-foreground">
            {p.showRiskTags !== false ? "卡片底部显示标签" : "隐藏标签"}
          </span>
        </div>
      </CfgField>

      <CfgField label="展示注册资本">
        <div className="flex items-center gap-2">
          <Switch
            checked={p.showRegisteredCapital !== false}
            onCheckedChange={(c) => patchProps({ showRegisteredCapital: c })}
          />
          <span className="text-xs text-muted-foreground">
            {p.showRegisteredCapital !== false ? "显示注册资本" : "隐藏注册资本"}
          </span>
        </div>
      </CfgField>

      <p className="rounded-md border border-dashed px-2 py-1.5 text-xs text-muted-foreground">
        企业查询卡片不支持配置默认值
      </p>
    </>
  );
}

// ---- 参考模板二：采购明细报价表（DEMO_PURCHASE_ITEMS）配置面板 ----
export function DemoPurchaseItemsConfigPanel({ field, onChange }: CustomFieldConfigProps) {
  const p = (field.props ?? {}) as DemoPurchaseItemsProps;
  const patchProps = (next: Partial<DemoPurchaseItemsProps>) =>
    onChange({ props: { ...field.props, ...next } });

  return (
    <>
      <Separator />
      <div className="text-xs font-medium text-muted-foreground">采购明细报价表配置（Demo）</div>

      <CfgField label="币种">
        <Select
          value={p.currency ?? "CNY"}
          onValueChange={(v) => patchProps({ currency: v as DemoPurchaseCurrency })}
        >
          <SelectTrigger className="h-8">
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper">
            <SelectItem value="CNY">人民币（CNY ¥）</SelectItem>
            <SelectItem value="USD">美元（USD $）</SelectItem>
            <SelectItem value="EUR">欧元（EUR €）</SelectItem>
          </SelectContent>
        </Select>
      </CfgField>

      <div className="grid grid-cols-2 gap-2">
        <CfgField label="最少明细行数">
          <Input
            type="number"
            min={0}
            value={p.minRows ?? ""}
            onChange={(e) => patchProps({ minRows: parseNullableInt(e.target.value) })}
            placeholder="不限"
            className="h-8"
          />
        </CfgField>
        <CfgField label="最多明细行数">
          <Input
            type="number"
            min={1}
            value={p.maxRows ?? ""}
            onChange={(e) => patchProps({ maxRows: parseNullableInt(e.target.value) })}
            placeholder="20"
            className="h-8"
          />
        </CfgField>
      </div>

      <CfgField label="总金额上限">
        <Input
          type="number"
          min={0.01}
          step="0.01"
          value={p.maxTotalAmount ?? ""}
          onChange={(e) => patchProps({ maxTotalAmount: parseNullableNum(e.target.value) })}
          placeholder="不限"
          className="h-8"
        />
      </CfgField>

      <CfgField label="允许手动新增临时行">
        <div className="flex items-center gap-2">
          <Switch
            checked={p.allowCustomItem !== false}
            onCheckedChange={(c) => patchProps({ allowCustomItem: c })}
          />
          <span className="text-xs text-muted-foreground">
            {p.allowCustomItem !== false ? "支持目录选品与手动添加" : "仅限从集采目录选品（锁定目录单价）"}
          </span>
        </div>
      </CfgField>

      <CfgField label="启用行级折扣率">
        <div className="flex items-center gap-2">
          <Switch
            checked={p.allowDiscount === true}
            onCheckedChange={(c) => patchProps({ allowDiscount: c })}
          />
          <span className="text-xs text-muted-foreground">
            {p.allowDiscount === true ? "可填 0.01~1.00 折扣率" : "关闭（固定 1.00 无折扣）"}
          </span>
        </div>
      </CfgField>

      <p className="rounded-md border border-dashed px-2 py-1.5 text-xs text-muted-foreground">
        采购明细报价表不支持配置默认值
      </p>
    </>
  );
}
