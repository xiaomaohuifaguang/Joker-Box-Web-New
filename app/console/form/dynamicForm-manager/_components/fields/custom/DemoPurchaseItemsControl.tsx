"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Calculator,
  Loader2,
  PackagePlus,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { notifyApiError } from "@/lib/api";
import { invokeCustomFieldAction } from "@/lib/api/dynamicForm";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type {
  DemoCatalogItem,
  DemoPurchaseCurrency,
  DemoPurchaseItemRow,
  DemoPurchaseItemsDisplayValue,
  DemoPurchaseItemsProps,
  DemoPurchaseItemsValue,
} from "@/types";
import type { CustomFieldControlProps } from "./types";
import { useDismissOnOutside } from "../useDismissOnOutside";

const CURRENCY_SYMBOL: Record<DemoPurchaseCurrency, string> = {
  CNY: "¥",
  USD: "$",
  EUR: "€",
};

const CATALOG_CATEGORIES = [
  "",
  "IT设备",
  "云资源",
  "办公家具",
  "办公耗材",
  "软件订阅",
  "外部服务",
];

function round2(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

function formatMoney(amount: number, currency: DemoPurchaseCurrency): string {
  const sym = CURRENCY_SYMBOL[currency] ?? "¥";
  return `${sym}${round2(amount).toLocaleString("zh-CN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function emptyPurchaseValue(
  currency: DemoPurchaseCurrency = "CNY",
): DemoPurchaseItemsValue {
  return {
    currency,
    items: [],
    itemCount: 0,
    totalQuantity: 0,
    totalAmount: 0,
    maxUnitPrice: 0,
  };
}

export function normalizePurchaseValue(
  v: unknown,
  defaultCurrency: DemoPurchaseCurrency = "CNY",
  allowDiscount = true,
  trustServerTotals = false,
): DemoPurchaseItemsValue {
  if (!v || typeof v !== "object" || Array.isArray(v)) {
    return emptyPurchaseValue(defaultCurrency);
  }
  const o = v as Record<string, unknown>;
  const currency =
    o.currency === "CNY" || o.currency === "USD" || o.currency === "EUR"
      ? o.currency
      : defaultCurrency;
  const rawItems = Array.isArray(o.items) ? o.items : [];
  const items: DemoPurchaseItemRow[] = rawItems
    .filter((r): r is Record<string, unknown> => r != null && typeof r === "object")
    .map((r) => {
      const quantity = typeof r.quantity === "number" ? r.quantity : Number(r.quantity) || 1;
      const unitPrice = typeof r.unitPrice === "number" ? r.unitPrice : Number(r.unitPrice) || 0;
      const rawDiscount =
        typeof r.discountRate === "number"
          ? r.discountRate
          : Number(r.discountRate) || 1;
      const discountRate = allowDiscount ? rawDiscount : 1;
      const subtotal =
        trustServerTotals && typeof r.subtotal === "number" && Number.isFinite(r.subtotal)
          ? r.subtotal
          : round2(Math.max(0, quantity) * Math.max(0, unitPrice) * Math.max(0, discountRate));
      return {
        skuCode: typeof r.skuCode === "string" && r.skuCode ? r.skuCode : undefined,
        itemName: typeof r.itemName === "string" ? r.itemName : "",
        spec: typeof r.spec === "string" ? r.spec : "",
        unit: typeof r.unit === "string" ? r.unit : "件",
        quantity,
        unitPrice,
        discountRate,
        subtotal,
        remark: typeof r.remark === "string" ? r.remark : "",
      };
    });
  if (trustServerTotals) {
    const fallback = recomputePurchaseValue(items, currency, allowDiscount);
    return {
      currency,
      items,
      itemCount: typeof o.itemCount === "number" ? o.itemCount : fallback.itemCount,
      totalQuantity:
        typeof o.totalQuantity === "number" ? o.totalQuantity : fallback.totalQuantity,
      totalAmount: typeof o.totalAmount === "number" ? o.totalAmount : fallback.totalAmount,
      maxUnitPrice: typeof o.maxUnitPrice === "number" ? o.maxUnitPrice : fallback.maxUnitPrice,
    };
  }
  return recomputePurchaseValue(items, currency, allowDiscount);
}

function recomputePurchaseValue(
  items: DemoPurchaseItemRow[],
  currency: DemoPurchaseCurrency,
  allowDiscount: boolean,
): DemoPurchaseItemsValue {
  let totalQuantity = 0;
  let totalAmount = 0;
  let maxUnitPrice = 0;
  const normalized = items.map((row) => {
    const qty = Number.isFinite(row.quantity) ? row.quantity : 0;
    const price = Number.isFinite(row.unitPrice) ? row.unitPrice : 0;
    const discount = allowDiscount
      ? Number.isFinite(row.discountRate)
        ? row.discountRate
        : 1
      : 1;
    const subtotal = round2(Math.max(0, qty) * Math.max(0, price) * Math.max(0, discount));
    totalQuantity += qty;
    totalAmount = round2(totalAmount + subtotal);
    if (price > maxUnitPrice) maxUnitPrice = round2(price);
    return {
      ...row,
      discountRate: discount,
      subtotal,
    };
  });
  return {
    currency,
    items: normalized,
    itemCount: normalized.length,
    totalQuantity,
    totalAmount,
    maxUnitPrice,
  };
}

// 参考模板二：采购明细报价表（DEMO_PURCHASE_ITEMS）。
// 示范：自定义业务表格 + 目录选品回调（searchCatalog）+ 本地实时算 + 底部服务端核价（recalculate）。
export function DemoPurchaseItemsControl({
  field,
  value,
  onChange,
  displayValue,
  disabled = false,
  formData,
}: CustomFieldControlProps) {
  const props = (field.props ?? {}) as DemoPurchaseItemsProps;
  const currency: DemoPurchaseCurrency = props.currency ?? "CNY";
  const allowCustomItem = props.allowCustomItem !== false;
  const allowDiscount = props.allowDiscount === true;
  const maxRows = props.maxRows ?? null;
  const maxTotalAmount = props.maxTotalAmount ?? null;

  const data = useMemo(
    () => normalizePurchaseValue(value, currency, allowDiscount, true),
    [value, currency, allowDiscount],
  );
  const dv =
    displayValue && typeof displayValue === "object" && !Array.isArray(displayValue)
      ? (displayValue as DemoPurchaseItemsDisplayValue)
      : null;

  const [catalogOpen, setCatalogOpen] = useState(false);
  const [keyword, setKeyword] = useState("");
  const [category, setCategory] = useState("");
  const [catalog, setCatalog] = useState<DemoCatalogItem[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [recalculating, setRecalculating] = useState(false);
  const catalogRef = useRef<HTMLDivElement>(null);

  useDismissOnOutside(catalogOpen, catalogRef, () => setCatalogOpen(false));

  const canQueryCatalog = catalogOpen && !disabled;
  const querySig = `${canQueryCatalog ? 1 : 0}|${keyword}|${category}`;
  const [prevSig, setPrevSig] = useState(querySig);
  if (prevSig !== querySig) {
    setPrevSig(querySig);
    setCatalogLoading(canQueryCatalog);
  }

  useEffect(() => {
    if (!canQueryCatalog) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      invokeCustomFieldAction<DemoCatalogItem[]>({
        customType: "DEMO_PURCHASE_ITEMS",
        action: "searchCatalog",
        params: {
          keyword: keyword.trim(),
          category,
          limit: 20,
        },
        fieldId: field.fieldId,
        formData,
      })
        .then((list) => {
          if (!cancelled) setCatalog(Array.isArray(list) ? list : []);
        })
        .catch((err) => {
          if (!cancelled) {
            setCatalog([]);
            notifyApiError(err, "加载商品目录失败");
          }
        })
        .finally(() => {
          if (!cancelled) setCatalogLoading(false);
        });
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canQueryCatalog, keyword, category, field.fieldId]);

  function emitItems(nextItems: DemoPurchaseItemRow[]) {
    onChange(recomputePurchaseValue(nextItems, currency, allowDiscount));
  }

  function canAddRow(): boolean {
    if (maxRows != null && data.items.length >= maxRows) {
      toast.warning(`最多添加 ${maxRows} 条明细`);
      return false;
    }
    return true;
  }

  function addCatalogItem(item: DemoCatalogItem) {
    if (!canAddRow()) return;
    const row: DemoPurchaseItemRow = {
      skuCode: item.skuCode,
      itemName: item.itemName,
      spec: item.spec,
      unit: item.unit,
      quantity: 1,
      unitPrice: item.unitPrice,
      discountRate: 1,
      subtotal: round2(item.unitPrice),
      remark: "",
    };
    emitItems([...data.items, row]);
    setCatalogOpen(false);
  }

  function addBlankRow() {
    if (!canAddRow()) return;
    const row: DemoPurchaseItemRow = {
      itemName: "",
      spec: "",
      unit: "件",
      quantity: 1,
      unitPrice: 0,
      discountRate: 1,
      subtotal: 0,
      remark: "",
    };
    emitItems([...data.items, row]);
  }

  function patchRow(index: number, patch: Partial<DemoPurchaseItemRow>) {
    emitItems(data.items.map((r, i) => (i === index ? { ...r, ...patch } : r)));
  }

  function removeRow(index: number) {
    emitItems(data.items.filter((_, i) => i !== index));
  }

  // 底部「服务端核价」：调用 action = "recalculate" 示范后端 BigDecimal 权威试算。
  async function handleServerRecalculate() {
    if (data.items.length === 0 || recalculating) return;
    setRecalculating(true);
    try {
      const result = await invokeCustomFieldAction<DemoPurchaseItemsValue>({
        customType: "DEMO_PURCHASE_ITEMS",
        action: "recalculate",
        params: {
          currency,
          allowDiscount,
          allowCustomItem,
          items: data.items,
        },
        fieldId: field.fieldId,
        formData,
      });
      if (result && typeof result === "object") {
        // 保留服务端 BigDecimal 权威核价结果，不再用本地浮点重算覆写。
        onChange(normalizePurchaseValue(result, currency, allowDiscount, true));
        toast.success("服务端核价完成，已同步权威金额");
      }
    } catch (err) {
      notifyApiError(err, "服务端核价失败");
    } finally {
      setRecalculating(false);
    }
  }

  const overBudget = maxTotalAmount != null && data.totalAmount > maxTotalAmount;
  const formattedTotal =
    disabled && dv?.formattedTotalAmount && dv.totalAmount === data.totalAmount
      ? dv.formattedTotalAmount
      : formatMoney(data.totalAmount, currency);

  return (
    <div className="flex flex-col gap-2 rounded-lg border bg-surface p-3">
      {/* 顶部工具栏（编辑态） */}
      {!disabled && (
        <div className="flex flex-wrap items-center gap-2">
          <div ref={catalogRef} className="relative">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setCatalogOpen((o) => !o)}
            >
              <PackagePlus className="h-3.5 w-3.5" />
              从目录选品
            </Button>
            {catalogOpen && (
              <div className="absolute left-0 top-full z-30 mt-1 w-80 rounded-md border bg-popover shadow-md sm:w-[28rem]">
                <div className="flex flex-col gap-2 border-b p-2">
                  <div className="relative">
                    <Search className="absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      autoFocus
                      value={keyword}
                      onChange={(e) => setKeyword(e.target.value)}
                      placeholder="搜索商品名称 / SKU / 规格"
                      className="h-8 pl-7 text-xs"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {CATALOG_CATEGORIES.map((cat) => (
                      <button
                        key={cat || "__all__"}
                        type="button"
                        onClick={() => setCategory(cat)}
                        className={cn(
                          "rounded-full border px-2 py-0.5 text-[11px] transition-colors",
                          category === cat
                            ? "border-brand bg-brand/10 font-medium text-brand"
                            : "border-border text-muted-foreground hover:bg-muted",
                        )}
                      >
                        {cat || "全部"}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="max-h-64 overflow-y-auto p-1">
                  {catalogLoading ? (
                    <div className="flex items-center justify-center gap-1.5 py-6 text-xs text-muted-foreground">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      加载目录中…
                    </div>
                  ) : catalog.length === 0 ? (
                    <p className="py-6 text-center text-xs text-muted-foreground">无匹配商品</p>
                  ) : (
                    catalog.map((item) => (
                      <button
                        key={item.skuCode}
                        type="button"
                        onClick={() => addCatalogItem(item)}
                        className="flex w-full items-start gap-2 rounded-md px-2.5 py-2 text-left transition-colors hover:bg-accent"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="truncate text-xs font-medium text-foreground">
                              {item.itemName}
                            </span>
                            {item.tag && (
                              <Badge variant="secondary" className="text-[10px]">
                                {item.tag}
                              </Badge>
                            )}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-muted-foreground">
                            <span className="font-mono">{item.skuCode}</span>
                            <span>{item.spec}</span>
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <div className="text-xs font-semibold tabular-nums text-foreground">
                            {formatMoney(item.unitPrice, currency)}
                          </div>
                          <div className="text-[10px] text-muted-foreground">/{item.unit}</div>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {allowCustomItem && (
            <Button type="button" variant="outline" size="sm" onClick={addBlankRow}>
              <Plus className="h-3.5 w-3.5" />
              新增临时行
            </Button>
          )}

          <span className="ml-auto text-xs text-muted-foreground">
            币种：{currency}（{CURRENCY_SYMBOL[currency]}）
            {maxRows != null ? ` · ${data.items.length}/${maxRows} 行` : ""}
          </span>
        </div>
      )}

      {/* 明细表格 */}
      {data.items.length === 0 ? (
        <div className="rounded-md border border-dashed bg-background/50 py-6 text-center text-xs text-muted-foreground">
          {disabled
            ? "暂无采购明细"
            : allowCustomItem
              ? "点击「从目录选品」或「新增临时行」添加采购明细"
              : "点击「从目录选品」从集采目录选择商品"}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-md border bg-background">
          <table className="w-full min-w-[680px] border-collapse text-xs">
            <thead>
              <tr className="border-b bg-muted/40 text-left text-muted-foreground">
                <th className="px-2.5 py-2 font-medium">品名 / SKU</th>
                <th className="w-32 px-2 py-2 font-medium">规格</th>
                <th className="w-16 px-2 py-2 font-medium">单位</th>
                <th className="w-20 px-2 py-2 text-right font-medium">数量</th>
                <th className="w-28 px-2 py-2 text-right font-medium">
                  单价（{CURRENCY_SYMBOL[currency]}）
                </th>
                {allowDiscount && (
                  <th className="w-20 px-2 py-2 text-right font-medium">折扣</th>
                )}
                <th className="w-28 px-2 py-2 text-right font-medium">小计</th>
                <th className="w-32 px-2 py-2 font-medium">备注</th>
                {!disabled && <th className="w-10 px-1 py-2" />}
              </tr>
            </thead>
            <tbody className="divide-y">
              {data.items.map((row, idx) => {
                // 仅目录模式锁定目录单价与品名，体现防篡改约束
                const lockCatalogFields = !allowCustomItem && Boolean(row.skuCode);
                return (
                  <tr key={`${row.skuCode ?? "custom"}-${idx}`} className="align-middle">
                    <td className="px-2.5 py-1.5">
                      {disabled || lockCatalogFields ? (
                        <div className="flex flex-col gap-0.5">
                          <span className="font-medium text-foreground">{row.itemName || "-"}</span>
                          {row.skuCode && (
                            <span className="font-mono text-[10px] text-muted-foreground">
                              {row.skuCode}
                            </span>
                          )}
                        </div>
                      ) : (
                        <div className="flex flex-col gap-0.5">
                          <Input
                            value={row.itemName}
                            onChange={(e) => patchRow(idx, { itemName: e.target.value })}
                            placeholder="品名（必填）"
                            maxLength={64}
                            className="h-7 text-xs"
                          />
                          {row.skuCode && (
                            <span className="font-mono text-[10px] text-muted-foreground">
                              {row.skuCode}
                            </span>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="px-2 py-1.5">
                      {disabled || lockCatalogFields ? (
                        <span className="text-muted-foreground">{row.spec || "-"}</span>
                      ) : (
                        <Input
                          value={row.spec ?? ""}
                          onChange={(e) => patchRow(idx, { spec: e.target.value })}
                          placeholder="规格"
                          className="h-7 text-xs"
                        />
                      )}
                    </td>
                    <td className="px-2 py-1.5">
                      {disabled || lockCatalogFields ? (
                        <span>{row.unit || "-"}</span>
                      ) : (
                        <Input
                          value={row.unit ?? ""}
                          onChange={(e) => patchRow(idx, { unit: e.target.value })}
                          placeholder="件"
                          className="h-7 text-xs"
                        />
                      )}
                    </td>
                    <td className="px-2 py-1.5 text-right">
                      {disabled ? (
                        <span className="tabular-nums">{row.quantity}</span>
                      ) : (
                        <Input
                          type="number"
                          min={1}
                          step={1}
                          value={row.quantity}
                          onChange={(e) =>
                            patchRow(idx, {
                              quantity: Math.max(1, Math.trunc(Number(e.target.value) || 1)),
                            })
                          }
                          className="h-7 text-right tabular-nums text-xs"
                        />
                      )}
                    </td>
                    <td className="px-2 py-1.5 text-right">
                      {disabled || lockCatalogFields ? (
                        <span className="tabular-nums">{round2(row.unitPrice).toFixed(2)}</span>
                      ) : (
                        <Input
                          type="number"
                          min={0}
                          step="0.01"
                          value={row.unitPrice}
                          onChange={(e) =>
                            patchRow(idx, {
                              unitPrice: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="h-7 text-right tabular-nums text-xs"
                        />
                      )}
                    </td>
                    {allowDiscount && (
                      <td className="px-2 py-1.5 text-right">
                        {disabled ? (
                          <span className="tabular-nums">{row.discountRate.toFixed(2)}</span>
                        ) : (
                          <Input
                            type="number"
                            min={0.01}
                            max={1}
                            step="0.05"
                            value={row.discountRate}
                            onChange={(e) => {
                              const raw = Number(e.target.value);
                              patchRow(idx, {
                                discountRate: Number.isFinite(raw) ? raw : 1,
                              });
                            }}
                            className="h-7 text-right tabular-nums text-xs"
                          />
                        )}
                      </td>
                    )}
                    <td className="px-2 py-1.5 text-right font-medium tabular-nums text-foreground">
                      {formatMoney(row.subtotal, currency)}
                    </td>
                    <td className="px-2 py-1.5">
                      {disabled ? (
                        <span className="text-muted-foreground">{row.remark || "-"}</span>
                      ) : (
                        <Input
                          value={row.remark ?? ""}
                          onChange={(e) => patchRow(idx, { remark: e.target.value })}
                          placeholder="备注"
                          className="h-7 text-xs"
                        />
                      )}
                    </td>
                    {!disabled && (
                      <td className="px-1 py-1.5 text-center">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-muted-foreground hover:text-destructive"
                          onClick={() => removeRow(idx)}
                          aria-label="删除明细行"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* 底部汇总条 + 服务端核价按钮 */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t pt-2 text-xs">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground">
          <span>共 {data.itemCount} 项</span>
          <span>总计 {data.totalQuantity} 件</span>
          {data.itemCount > 0 && (
            <span className="tabular-nums">
              最高单价 {formatMoney(data.maxUnitPrice, currency)}
            </span>
          )}
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <div className="flex items-baseline gap-1.5">
            <span className="text-muted-foreground">合计</span>
            <span
              className={cn(
                "text-base font-bold tabular-nums",
                overBudget ? "text-destructive" : "text-foreground",
              )}
            >
              {formattedTotal}
            </span>
          </div>
          {!disabled && data.items.length > 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 px-2 text-xs"
              disabled={recalculating}
              onClick={() => void handleServerRecalculate()}
            >
              {recalculating ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Calculator className="h-3 w-3" />
              )}
              服务端核价
            </Button>
          )}
        </div>
      </div>

      {overBudget && (
        <div className="flex items-center gap-1.5 rounded-md border border-destructive/30 bg-destructive/10 px-2.5 py-1.5 text-xs text-destructive">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          <span>
            采购总金额超出上限（最大允许 {formatMoney(maxTotalAmount!, currency)}）
          </span>
        </div>
      )}
    </div>
  );
}
