"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Building2,
  Loader2,
  PenLine,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { notifyApiError } from "@/lib/api";
import { invokeCustomFieldAction } from "@/lib/api/dynamicForm";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type {
  DemoCompanyCardProps,
  DemoCompanyDisplayValue,
  DemoCompanySnapshot,
  DemoCompanyStatus,
  DemoRiskLevel,
  DemoRiskTone,
} from "@/types";
import type { CustomFieldControlProps } from "./types";
import { useDismissOnOutside } from "../useDismissOnOutside";

const STATUS_LABELS: Record<DemoCompanyStatus, string> = {
  ACTIVE: "存续",
  ABNORMAL: "经营异常",
  REVOKED: "已注销",
};

const RISK_LABELS: Record<DemoRiskLevel, string> = {
  LOW: "低风险",
  MEDIUM: "中风险",
  HIGH: "高风险",
};

const RISK_TONES: Record<DemoRiskLevel, DemoRiskTone> = {
  LOW: "success",
  MEDIUM: "warning",
  HIGH: "danger",
};

export function normalizeCompanySnapshot(v: unknown): DemoCompanySnapshot | null {
  if (!v || typeof v !== "object" || Array.isArray(v)) return null;
  const o = v as Record<string, unknown>;
  const creditCode = typeof o.creditCode === "string" ? o.creditCode.trim() : "";
  const companyName = typeof o.companyName === "string" ? o.companyName.trim() : "";
  if (!creditCode && !companyName) return null;
  return {
    creditCode: creditCode || null,
    companyName: companyName || null,
    legalPerson: typeof o.legalPerson === "string" && o.legalPerson.trim() ? o.legalPerson.trim() : null,
    registeredCapital:
      typeof o.registeredCapital === "string" && o.registeredCapital.trim()
        ? o.registeredCapital.trim()
        : null,
    establishDate:
      typeof o.establishDate === "string" && o.establishDate.trim() ? o.establishDate.trim() : null,
    status: (o.status as DemoCompanyStatus | null | undefined) ?? null,
    creditScore: typeof o.creditScore === "number" ? o.creditScore : null,
    riskLevel: (o.riskLevel as DemoRiskLevel | null | undefined) ?? null,
    riskTags: Array.isArray(o.riskTags)
      ? o.riskTags.filter((t): t is string => typeof t === "string")
      : [],
    verified: o.verified === true,
    verifiedAt: typeof o.verifiedAt === "string" && o.verifiedAt.trim() ? o.verifiedAt.trim() : null,
  };
}

function toDisplayInfo(
  snap: DemoCompanySnapshot,
  dv?: DemoCompanyDisplayValue | null,
): DemoCompanyDisplayValue {
  const sameEntity =
    dv &&
    ((dv.creditCode && dv.creditCode === snap.creditCode) ||
      (!dv.creditCode && dv.companyName === snap.companyName));
  const riskLevel = snap.riskLevel ?? null;
  const status = snap.status ?? null;
  return {
    ...snap,
    statusLabel:
      (sameEntity ? dv?.statusLabel : undefined) ??
      (status ? STATUS_LABELS[status] ?? status : null),
    riskLevelLabel:
      (sameEntity ? dv?.riskLevelLabel : undefined) ??
      (riskLevel ? RISK_LABELS[riskLevel] ?? riskLevel : null),
    riskTone:
      (sameEntity ? dv?.riskTone : undefined) ??
      (riskLevel ? RISK_TONES[riskLevel] ?? "neutral" : "neutral"),
  };
}

function toneBorderClass(tone?: DemoRiskTone | null): string {
  switch (tone) {
    case "success":
      return "border-l-success";
    case "warning":
      return "border-l-warning";
    case "danger":
      return "border-l-destructive";
    default:
      return "border-l-border";
  }
}

function toneBadgeVariant(
  tone?: DemoRiskTone | null,
): "success" | "warning" | "destructive" | "secondary" {
  switch (tone) {
    case "success":
      return "success";
    case "warning":
      return "warning";
    case "danger":
      return "destructive";
    default:
      return "secondary";
  }
}

function toneScoreClass(tone?: DemoRiskTone | null): string {
  switch (tone) {
    case "success":
      return "text-success";
    case "warning":
      return "text-warning";
    case "danger":
      return "text-destructive";
    default:
      return "text-muted-foreground";
  }
}

// 参考模板一：企业信用查询卡片（DEMO_COMPANY_CARD）。
// 示范：POST /dynamicForm/custom/action 两步回调（search -> detail）+ 语义卡片展示 + 可选手动录入。
export function DemoCompanyCardControl({
  field,
  value,
  onChange,
  displayValue,
  disabled = false,
  formData,
}: CustomFieldControlProps) {
  const props = (field.props ?? {}) as DemoCompanyCardProps;
  const allowManualInput = props.allowManualInput === true;
  const showRiskTags = props.showRiskTags !== false;
  const showRegisteredCapital = props.showRegisteredCapital !== false;
  const minCreditScore = props.minCreditScore ?? null;
  const blockRiskLevels = useMemo(
    () => (Array.isArray(props.blockRiskLevels) ? props.blockRiskLevels : []),
    [props.blockRiskLevels],
  );

  // 手动编辑态读取原始字符串（不 trim，允许正常输入空格，也不因仅填法人/注册资本就被清空）。
  const rawManual =
    value && typeof value === "object" && !Array.isArray(value)
      ? (value as Partial<DemoCompanySnapshot>)
      : null;

  const snapshot = useMemo(() => normalizeCompanySnapshot(value), [value]);
  const dv =
    displayValue && typeof displayValue === "object" && !Array.isArray(displayValue)
      ? (displayValue as DemoCompanyDisplayValue)
      : null;

  const [manualMode, setManualMode] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [keyword, setKeyword] = useState("");
  const [results, setResults] = useState<DemoCompanyDisplayValue[]>([]);
  const [searching, setSearching] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  useDismissOnOutside(searchOpen, searchBoxRef, () => setSearchOpen(false));

  // 搜索防抖回调：action = "search"。
  const canSearch = searchOpen && !disabled;
  const searchSig = `${canSearch ? 1 : 0}|${keyword}`;
  const [prevSig, setPrevSig] = useState(searchSig);
  if (prevSig !== searchSig) {
    setPrevSig(searchSig);
    setSearching(canSearch);
  }

  useEffect(() => {
    if (!canSearch) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      invokeCustomFieldAction<DemoCompanyDisplayValue[]>({
        customType: "DEMO_COMPANY_CARD",
        action: "search",
        params: { keyword: keyword.trim(), limit: 10 },
        fieldId: field.fieldId,
        formData,
      })
        .then((list) => {
          if (!cancelled) setResults(Array.isArray(list) ? list : []);
        })
        .catch((err) => {
          if (!cancelled) {
            setResults([]);
            notifyApiError(err, "企业查询失败");
          }
        })
        .finally(() => {
          if (!cancelled) setSearching(false);
        });
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canSearch, keyword, field.fieldId]);

  // 点选搜索结果 -> 调 action = "detail" 拉取带 verifiedAt 的权威档案。
  async function pickCompany(item: DemoCompanyDisplayValue) {
    if (!item.creditCode) return;
    setSearchOpen(false);
    setVerifying(true);
    try {
      const detail = await invokeCustomFieldAction<DemoCompanyDisplayValue>({
        customType: "DEMO_COMPANY_CARD",
        action: "detail",
        params: { creditCode: item.creditCode },
        fieldId: field.fieldId,
        formData,
      });
      const next = normalizeCompanySnapshot(detail);
      onChange(next);
      setManualMode(false);
    } catch (err) {
      notifyApiError(err, "拉取企业权威档案失败");
    } finally {
      setVerifying(false);
    }
  }

  function updateManualField(patch: Partial<DemoCompanySnapshot>) {
    const base: DemoCompanySnapshot =
      rawManual && rawManual.verified !== true
        ? {
            companyName: typeof rawManual.companyName === "string" ? rawManual.companyName : "",
            creditCode: typeof rawManual.creditCode === "string" ? rawManual.creditCode : "",
            legalPerson: typeof rawManual.legalPerson === "string" ? rawManual.legalPerson : "",
            registeredCapital:
              typeof rawManual.registeredCapital === "string" ? rawManual.registeredCapital : "",
            establishDate:
              typeof rawManual.establishDate === "string" ? rawManual.establishDate : "",
          }
        : {
            companyName: "",
            creditCode: "",
            legalPerson: "",
            registeredCapital: "",
            establishDate: "",
          };
    const merged: DemoCompanySnapshot = {
      ...base,
      ...patch,
      status: null,
      creditScore: null,
      riskLevel: null,
      riskTags: [],
      verified: false,
      verifiedAt: null,
    };
    const hasAny =
      Boolean(merged.companyName?.trim()) ||
      Boolean(merged.creditCode?.trim()) ||
      Boolean(merged.legalPerson?.trim()) ||
      Boolean(merged.registeredCapital?.trim()) ||
      Boolean(merged.establishDate?.trim());
    onChange(hasAny ? merged : null);
  }

  // 风控实时提示（提前提示用户，提交时由 validate.ts 与后端双重校验拦截）。
  const policyWarning = useMemo(() => {
    if (!snapshot) return null;
    if (minCreditScore != null) {
      if (snapshot.creditScore == null) {
        return `当前字段要求企业信用分不低于 ${minCreditScore}，请通过查询核验选择权威企业`;
      }
      if (snapshot.creditScore < minCreditScore) {
        return `该企业信用分（${snapshot.creditScore}）低于最低准入门槛（${minCreditScore}）`;
      }
    }
    if (
      blockRiskLevels.length > 0 &&
      snapshot.riskLevel != null &&
      blockRiskLevels.includes(snapshot.riskLevel)
    ) {
      const label = RISK_LABELS[snapshot.riskLevel] ?? snapshot.riskLevel;
      return `该企业风险等级为「${label}」，已被当前表单风控策略拦截`;
    }
    return null;
  }, [snapshot, minCreditScore, blockRiskLevels]);

  const showManualForm =
    !disabled &&
    allowManualInput &&
    (manualMode || (rawManual != null && rawManual.verified !== true));

  // ---- 1. 已选企业卡片（核验态，或只读态的手填企业） ----
  if (snapshot && !showManualForm) {
    const info = toDisplayInfo(snapshot, dv);
    return (
      <div
        className={cn(
          "rounded-lg border border-l-4 bg-surface p-3.5 shadow-xs transition-colors",
          toneBorderClass(info.riskTone),
        )}
      >
        <div className="flex flex-wrap items-start gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <Building2 className="h-4 w-4 shrink-0 text-brand" />
              <span className="text-sm font-semibold text-foreground">
                {info.companyName || "未命名企业"}
              </span>
              {info.verified ? (
                <Badge variant="success" className="gap-1 text-[11px]">
                  <ShieldCheck className="h-3 w-3" />
                  已核验
                </Badge>
              ) : (
                <Badge variant="outline" className="text-[11px]">
                  手动录入
                </Badge>
              )}
              {info.statusLabel && (
                <Badge
                  variant={
                    info.status === "ACTIVE"
                      ? "secondary"
                      : info.status === "ABNORMAL"
                        ? "warning"
                        : "destructive"
                  }
                  className="text-[11px]"
                >
                  {info.statusLabel}
                </Badge>
              )}
            </div>
            {info.creditCode && (
              <p className="mt-1 font-mono text-xs text-muted-foreground">
                统一社会信用代码：{info.creditCode}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2">
            {info.creditScore != null && (
              <div className="flex items-baseline gap-1.5 rounded-md border bg-background px-2.5 py-1">
                <span className="text-[11px] text-muted-foreground">信用分</span>
                <span className={cn("text-lg font-bold tabular-nums", toneScoreClass(info.riskTone))}>
                  {info.creditScore}
                </span>
                {info.riskLevelLabel && (
                  <Badge variant={toneBadgeVariant(info.riskTone)} className="text-[10px]">
                    {info.riskLevelLabel}
                  </Badge>
                )}
              </div>
            )}
            {!disabled && (
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 text-xs text-muted-foreground"
                  onClick={() => {
                    onChange(null);
                    setManualMode(false);
                    setSearchOpen(true);
                  }}
                >
                  <RefreshCw className="h-3 w-3" />
                  更换
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-muted-foreground hover:text-destructive"
                  onClick={() => {
                    onChange(null);
                    setManualMode(false);
                  }}
                  aria-label="清除企业"
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}
          </div>
        </div>

        <dl className="mt-3 grid gap-x-4 gap-y-1.5 border-t pt-2.5 text-xs sm:grid-cols-2 lg:grid-cols-4">
          {info.legalPerson && (
            <div>
              <dt className="text-muted-foreground">法定代表人</dt>
              <dd className="mt-0.5 font-medium text-foreground">{info.legalPerson}</dd>
            </div>
          )}
          {showRegisteredCapital && info.registeredCapital && (
            <div>
              <dt className="text-muted-foreground">注册资本</dt>
              <dd className="mt-0.5 font-medium text-foreground">{info.registeredCapital}</dd>
            </div>
          )}
          {info.establishDate && (
            <div>
              <dt className="text-muted-foreground">成立日期</dt>
              <dd className="mt-0.5 font-medium tabular-nums text-foreground">{info.establishDate}</dd>
            </div>
          )}
          {info.verifiedAt && (
            <div>
              <dt className="text-muted-foreground">核验时间</dt>
              <dd className="mt-0.5 font-mono text-[11px] text-muted-foreground">{info.verifiedAt}</dd>
            </div>
          )}
        </dl>

        {showRiskTags && (info.riskTags?.length ?? 0) > 0 && (
          <div className="mt-2.5 flex flex-wrap gap-1.5 border-t pt-2.5">
            {info.riskTags!.map((tag) => (
              <span
                key={tag}
                className={cn(
                  "rounded-full border px-2 py-0.5 text-[11px]",
                  info.riskTone === "danger"
                    ? "border-destructive/30 bg-destructive/10 text-destructive"
                    : info.riskTone === "warning"
                      ? "border-warning/30 bg-warning/10 text-warning"
                      : "border-border bg-muted/60 text-muted-foreground",
                )}
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        {policyWarning && (
          <div className="mt-2.5 flex items-center gap-1.5 rounded-md border border-destructive/30 bg-destructive/10 px-2.5 py-1.5 text-xs text-destructive">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            <span>{policyWarning}</span>
          </div>
        )}
      </div>
    );
  }

  // ---- 2. 只读空态 ----
  if (disabled) {
    return (
      <div className="rounded-md border border-dashed bg-muted/20 px-3 py-2.5 text-xs text-muted-foreground">
        未选择企业
      </div>
    );
  }

  // ---- 3. 手动录入表单（allowManualInput = true） ----
  if (showManualForm) {
    return (
      <div className="flex flex-col gap-2.5 rounded-lg border bg-surface p-3">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <PenLine className="h-3.5 w-3.5" />
            手动录入企业信息（未核验）
          </span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs"
            onClick={() => {
              onChange(null);
              setManualMode(false);
            }}
          >
            切回权威查询
          </Button>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          <Input
            data-df-control="input"
            value={typeof rawManual?.companyName === "string" ? rawManual.companyName : ""}
            onChange={(e) => updateManualField({ companyName: e.target.value })}
            placeholder="企业名称（必填）"
            maxLength={64}
            className="h-8 text-xs"
          />
          <Input
            data-df-control="input"
            value={typeof rawManual?.creditCode === "string" ? rawManual.creditCode : ""}
            onChange={(e) => updateManualField({ creditCode: e.target.value })}
            placeholder="统一社会信用代码（选填）"
            className="h-8 font-mono text-xs"
          />
          <Input
            data-df-control="input"
            value={typeof rawManual?.legalPerson === "string" ? rawManual.legalPerson : ""}
            onChange={(e) => updateManualField({ legalPerson: e.target.value })}
            placeholder="法定代表人（选填）"
            className="h-8 text-xs"
          />
          <Input
            data-df-control="input"
            value={typeof rawManual?.registeredCapital === "string" ? rawManual.registeredCapital : ""}
            onChange={(e) => updateManualField({ registeredCapital: e.target.value })}
            placeholder="注册资本（选填）"
            className="h-8 text-xs"
          />
          <Input
            data-df-control="input"
            value={typeof rawManual?.establishDate === "string" ? rawManual.establishDate : ""}
            onChange={(e) => updateManualField({ establishDate: e.target.value })}
            placeholder="成立日期，如 2020-01-01（选填）"
            className="h-8 text-xs"
          />
        </div>
        {policyWarning && (
          <div className="flex items-center gap-1.5 rounded-md border border-destructive/30 bg-destructive/10 px-2.5 py-1.5 text-xs text-destructive">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            <span>{policyWarning}</span>
          </div>
        )}
      </div>
    );
  }

  // ---- 4. 权威企业查询态（默认） ----
  return (
    <div ref={searchBoxRef} className="relative w-full">
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          {verifying ? (
            <Loader2 className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-brand" />
          ) : (
            <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          )}
          <Input
            data-df-control="input"
            value={keyword}
            disabled={verifying}
            onClick={() => setSearchOpen(true)}
            onChange={(e) => {
              setKeyword(e.target.value);
              setSearchOpen(true);
            }}
            placeholder={
              verifying
                ? "正在核验企业权威档案…"
                : field.placeholder || "点击或输入企业名称/信用代码搜索核验（内置演示库）"
            }
            className="pl-8 text-sm"
          />
        </div>
        {allowManualInput && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="shrink-0"
            onClick={() => {
              setSearchOpen(false);
              setManualMode(true);
            }}
          >
            <PenLine className="h-3.5 w-3.5" />
            手动录入
          </Button>
        )}
      </div>

      {searchOpen && !verifying && (
        <div className="absolute left-0 right-0 top-full z-30 mt-1 max-h-72 overflow-y-auto rounded-md border bg-popover p-1 shadow-md">
          {searching ? (
            <div className="flex items-center justify-center gap-1.5 py-6 text-xs text-muted-foreground">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              正在查询企业库…
            </div>
          ) : results.length === 0 ? (
            <p className="py-6 text-center text-xs text-muted-foreground">
              未找到匹配企业{allowManualInput ? "，可点击右侧「手动录入」" : ""}
            </p>
          ) : (
            results.map((item) => (
              <button
                key={item.creditCode ?? item.companyName}
                type="button"
                onClick={() => void pickCompany(item)}
                className="flex w-full items-start gap-2.5 rounded-md px-2.5 py-2 text-left transition-colors hover:bg-accent"
              >
                <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate text-xs font-medium text-foreground">
                      {item.companyName}
                    </span>
                    {item.statusLabel && (
                      <Badge
                        variant={
                          item.status === "ACTIVE"
                            ? "secondary"
                            : item.status === "ABNORMAL"
                              ? "warning"
                              : "destructive"
                        }
                        className="text-[10px]"
                      >
                        {item.statusLabel}
                      </Badge>
                    )}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[11px] text-muted-foreground">
                    <span className="font-mono">{item.creditCode}</span>
                    {item.legalPerson && <span>法人：{item.legalPerson}</span>}
                  </div>
                </div>
                {item.creditScore != null && (
                  <div className="shrink-0 text-right">
                    <div className={cn("text-sm font-bold tabular-nums", toneScoreClass(item.riskTone))}>
                      {item.creditScore} 分
                    </div>
                    {item.riskLevelLabel && (
                      <div className="text-[10px] text-muted-foreground">{item.riskLevelLabel}</div>
                    )}
                  </div>
                )}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
