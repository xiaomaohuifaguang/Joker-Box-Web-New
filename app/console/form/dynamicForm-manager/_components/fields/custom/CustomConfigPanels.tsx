"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getRoleSelector } from "@/lib/api/apiPath";
import type {
  OrgSelectorProps,
  OrgUserSelectorProps,
  SelectOption,
  UserSelectorProps,
} from "@/types";
import { useDismissOnOutside } from "../useDismissOnOutside";
import { OrgPicker } from "./OrgPicker";
import { OrgSelectorControl, toNumberArray } from "./OrgSelectorControl";
import { UserSelectorControl } from "./UserSelectorControl";
import {
  OrgUserSelectorControl,
  normalizeOrgUserValue,
} from "./OrgUserSelectorControl";
import type { CustomFieldConfigProps } from "./types";

export function CfgField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}

export function parseNullableInt(v: string): number | null {
  if (v.trim() === "") return null;
  const n = Number(v);
  return Number.isInteger(n) ? n : null;
}

// 根部门配置（全组织 -1 / 当前登录人部门 / 指定固定部门）。
function RootOrgConfig({
  value,
  onChange,
}: {
  value: number | "CURRENT_USER_ORG" | undefined;
  onChange: (next: number | "CURRENT_USER_ORG") => void;
}) {
  // 允许用户切到「指定根部门」后再选具体部门（此时 value 暂为 -1，不能立刻弹回 ALL）。
  const [pickingSpecified, setPickingSpecified] = useState(false);
  const [prevValue, setPrevValue] = useState(value);
  if (prevValue !== value) {
    setPrevValue(value);
    if (value === "CURRENT_USER_ORG" || (typeof value === "number" && value !== -1)) {
      setPickingSpecified(false);
    }
  }

  const mode =
    value === "CURRENT_USER_ORG"
      ? "CURRENT_USER_ORG"
      : (typeof value === "number" && value !== -1) || pickingSpecified
        ? "SPECIFIED"
        : "ALL";

  return (
    <CfgField label="可选根部门范围">
      <Select
        value={mode}
        onValueChange={(m) => {
          if (m === "ALL") {
            setPickingSpecified(false);
            onChange(-1);
          } else if (m === "CURRENT_USER_ORG") {
            setPickingSpecified(false);
            onChange("CURRENT_USER_ORG");
          } else {
            setPickingSpecified(true);
            if (typeof value !== "number" || value === -1) {
              onChange(-1);
            }
          }
        }}
      >
        <SelectTrigger className="h-8">
          <SelectValue />
        </SelectTrigger>
        <SelectContent position="popper">
          <SelectItem value="ALL">全部组织</SelectItem>
          <SelectItem value="CURRENT_USER_ORG">当前登录人所属部门</SelectItem>
          <SelectItem value="SPECIFIED">指定根部门</SelectItem>
        </SelectContent>
      </Select>
      {mode === "SPECIFIED" && (
        <OrgPicker
          value={typeof value === "number" && value !== -1 ? [value] : []}
          onChange={(ids) => {
            if (ids[0] != null) {
              onChange(ids[0]);
            } else {
              setPickingSpecified(true);
              onChange(-1);
            }
          }}
          multiple={false}
          checkStrictly
          rootOrgId={-1}
          excludeVirtualRoot
          showFullPath
          placeholder="选择限定根部门"
        />
      )}
    </CfgField>
  );
}

// 角色多选器（供 USER_SELECTOR scopeType=ROLE 配置 scopeIds，内联下拉不 portal）。
function RoleIdsPicker({
  value,
  onChange,
}: {
  value: number[];
  onChange: (ids: number[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState<SelectOption[]>([]);
  const [loading, setLoading] = useState(true);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    getRoleSelector()
      .then((list) => !cancelled && setOptions(list))
      .catch(() => !cancelled && setOptions([]))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  useDismissOnOutside(open, ref, () => setOpen(false));

  const nameMap = useMemo(() => {
    const m: Record<number, string> = {};
    for (const o of options) m[Number(o.key)] = o.value;
    return m;
  }, [options]);
  const selected = useMemo(() => new Set(value), [value]);

  function toggle(id: number) {
    onChange(selected.has(id) ? value.filter((x) => x !== id) : [...value, id]);
  }

  return (
    <div ref={ref} className="relative">
      <div
        role="button"
        tabIndex={0}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setOpen((o) => !o);
          }
        }}
        className="flex min-h-8 w-full cursor-pointer flex-wrap items-center gap-1 rounded-md border bg-background px-2 py-1 text-xs"
      >
        {value.length === 0 ? (
          <span className="text-muted-foreground">
            {loading ? "加载角色中…" : "选择限定角色（可多选）"}
          </span>
        ) : (
          value.map((id) => (
            <span
              key={id}
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1 rounded bg-muted px-1.5 py-0.5 text-xs"
            >
              {nameMap[id] ?? `角色 #${id}`}
              <button
                type="button"
                aria-label="移除角色"
                onClick={() => toggle(id)}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))
        )}
        <ChevronDown className="ml-auto h-3.5 w-3.5 shrink-0 text-muted-foreground" />
      </div>
      {open && (
        <div className="absolute left-0 right-0 top-full z-30 mt-1 max-h-48 overflow-y-auto rounded-md border bg-popover p-1 shadow-md">
          {options.length === 0 ? (
            <p className="py-4 text-center text-xs text-muted-foreground">
              {loading ? "加载中…" : "暂无角色"}
            </p>
          ) : (
            options.map((o) => {
              const id = Number(o.key);
              const on = selected.has(id);
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => toggle(id)}
                  className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-xs hover:bg-accent"
                >
                  <span
                    className={cn(
                      "flex h-3.5 w-3.5 items-center justify-center rounded-full border",
                      on && "border-brand bg-brand text-brand-foreground",
                    )}
                  >
                    {on && <Check className="h-2.5 w-2.5" />}
                  </span>
                  <span className="truncate">{o.value}</span>
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

// ---- 1. 部门选择器（ORG_SELECTOR）属性面板 ----
export function OrgSelectorConfigPanel({ field, onChange }: CustomFieldConfigProps) {
  const p = (field.props ?? {}) as OrgSelectorProps;
  const patchProps = (next: Partial<OrgSelectorProps>) =>
    onChange({ props: { ...field.props, ...next } });

  const multiple = p.multiple === true;
  const defaultValueMode = p.defaultValueMode ?? "NONE";

  return (
    <>
      <Separator />
      <div className="text-xs font-medium text-muted-foreground">部门选择器配置</div>

      <CfgField label="支持多选">
        <div className="flex items-center gap-2">
          <Switch
            checked={multiple}
            onCheckedChange={(c) => {
              const nextDefault = !c
                ? toNumberArray(field.defaultValue).slice(0, 1)
                : field.defaultValue;
              onChange({
                props: {
                  ...field.props,
                  multiple: c,
                  ...(!c ? { minCount: null, maxCount: null } : {}),
                },
                defaultValue: nextDefault,
              });
            }}
          />
          <span className="text-xs text-muted-foreground">{multiple ? "多选" : "单选"}</span>
        </div>
      </CfgField>

      {multiple && (
        <div className="grid grid-cols-2 gap-2">
          <CfgField label="最少选择数">
            <Input
              type="number"
              min={0}
              value={p.minCount ?? ""}
              onChange={(e) => patchProps({ minCount: parseNullableInt(e.target.value) })}
              placeholder="不限"
              className="h-8"
            />
          </CfgField>
          <CfgField label="最多选择数">
            <Input
              type="number"
              min={1}
              value={p.maxCount ?? ""}
              onChange={(e) => patchProps({ maxCount: parseNullableInt(e.target.value) })}
              placeholder="不限"
              className="h-8"
            />
          </CfgField>
        </div>
      )}

      <CfgField label="任意层级可选（checkStrictly）">
        <div className="flex items-center gap-2">
          <Switch
            checked={p.checkStrictly !== false}
            onCheckedChange={(c) => patchProps({ checkStrictly: c })}
          />
          <span className="text-xs text-muted-foreground">
            {p.checkStrictly !== false ? "可选任意层级部门" : "仅可选末级叶子部门"}
          </span>
        </div>
      </CfgField>

      <RootOrgConfig
        value={p.rootOrgId}
        onChange={(rootOrgId) => patchProps({ rootOrgId })}
      />

      <CfgField label="排除虚拟根节点">
        <div className="flex items-center gap-2">
          <Switch
            checked={p.excludeVirtualRoot !== false}
            onCheckedChange={(c) => patchProps({ excludeVirtualRoot: c })}
          />
          <span className="text-xs text-muted-foreground">
            {p.excludeVirtualRoot !== false ? "禁止选中「全部」" : "允许选中「全部」"}
          </span>
        </div>
      </CfgField>

      <CfgField label="展示完整路径">
        <div className="flex items-center gap-2">
          <Switch
            checked={p.showFullPath !== false}
            onCheckedChange={(c) => patchProps({ showFullPath: c })}
          />
          <span className="text-xs text-muted-foreground">
            {p.showFullPath !== false ? "总公司/研发中心/后端组" : "仅部门名称"}
          </span>
        </div>
      </CfgField>

      <Separator />
      <CfgField label="默认值模式">
        <Select
          value={defaultValueMode}
          onValueChange={(m) => {
            const mode = m as NonNullable<OrgSelectorProps["defaultValueMode"]>;
            onChange({
              props: { ...field.props, defaultValueMode: mode },
              ...(mode !== "STATIC" ? { defaultValue: [] } : {}),
            });
          }}
        >
          <SelectTrigger className="h-8">
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper">
            <SelectItem value="NONE">无默认值</SelectItem>
            <SelectItem value="STATIC">固定默认值</SelectItem>
            <SelectItem value="CURRENT_USER_ORG">当前登录人所属部门</SelectItem>
          </SelectContent>
        </Select>
      </CfgField>

      {defaultValueMode === "STATIC" && (
        <CfgField label="静态默认值">
          <OrgSelectorControl
            field={field}
            value={field.defaultValue}
            onChange={(v) => onChange({ defaultValue: v })}
            scene="design-default"
          />
        </CfgField>
      )}
    </>
  );
}

// ---- 2. 人员选择器（USER_SELECTOR）属性面板 ----
export function UserSelectorConfigPanel({ field, onChange }: CustomFieldConfigProps) {
  const p = (field.props ?? {}) as UserSelectorProps;
  const patchProps = (next: Partial<UserSelectorProps>) =>
    onChange({ props: { ...field.props, ...next } });

  const multiple = p.multiple === true;
  const scopeType = p.scopeType ?? "ALL";
  const defaultValueMode = p.defaultValueMode ?? "NONE";

  return (
    <>
      <Separator />
      <div className="text-xs font-medium text-muted-foreground">人员选择器配置</div>

      <CfgField label="支持多选">
        <div className="flex items-center gap-2">
          <Switch
            checked={multiple}
            onCheckedChange={(c) => {
              const nextDefault = !c
                ? toNumberArray(field.defaultValue).slice(0, 1)
                : field.defaultValue;
              onChange({
                props: {
                  ...field.props,
                  multiple: c,
                  ...(!c ? { minCount: null, maxCount: null } : {}),
                },
                defaultValue: nextDefault,
              });
            }}
          />
          <span className="text-xs text-muted-foreground">{multiple ? "多选" : "单选"}</span>
        </div>
      </CfgField>

      {multiple && (
        <div className="grid grid-cols-2 gap-2">
          <CfgField label="最少选择数">
            <Input
              type="number"
              min={0}
              value={p.minCount ?? ""}
              onChange={(e) => patchProps({ minCount: parseNullableInt(e.target.value) })}
              placeholder="不限"
              className="h-8"
            />
          </CfgField>
          <CfgField label="最多选择数">
            <Input
              type="number"
              min={1}
              value={p.maxCount ?? ""}
              onChange={(e) => patchProps({ maxCount: parseNullableInt(e.target.value) })}
              placeholder="不限"
              className="h-8"
            />
          </CfgField>
        </div>
      )}

      <CfgField label="候选范围">
        <Select
          value={scopeType}
          onValueChange={(v) =>
            patchProps({
              scopeType: v as NonNullable<UserSelectorProps["scopeType"]>,
              scopeIds: [],
            })
          }
        >
          <SelectTrigger className="h-8">
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper">
            <SelectItem value="ALL">全部人员</SelectItem>
            <SelectItem value="ORG">指定部门</SelectItem>
            <SelectItem value="ROLE">指定角色</SelectItem>
            <SelectItem value="CURRENT_USER_ORG">当前登录人所属部门</SelectItem>
          </SelectContent>
        </Select>
      </CfgField>

      {scopeType === "ORG" && (
        <CfgField label="限定部门（必填）">
          <OrgPicker
            value={Array.isArray(p.scopeIds) ? p.scopeIds : []}
            onChange={(ids) => patchProps({ scopeIds: ids })}
            multiple
            checkStrictly
            rootOrgId={-1}
            excludeVirtualRoot
            showFullPath
            placeholder="选择限定部门"
          />
        </CfgField>
      )}

      {scopeType === "ROLE" && (
        <CfgField label="限定角色（必填）">
          <RoleIdsPicker
            value={Array.isArray(p.scopeIds) ? p.scopeIds : []}
            onChange={(ids) => patchProps({ scopeIds: ids })}
          />
        </CfgField>
      )}

      {(scopeType === "ORG" || scopeType === "CURRENT_USER_ORG") && (
        <CfgField label="包含下级子部门人员">
          <div className="flex items-center gap-2">
            <Switch
              checked={p.includeSubOrg !== false}
              onCheckedChange={(c) => patchProps({ includeSubOrg: c })}
            />
            <span className="text-xs text-muted-foreground">
              {p.includeSubOrg !== false ? "含下级部门成员" : "仅当前部门直属成员"}
            </span>
          </div>
        </CfgField>
      )}

      <CfgField label="展示所属部门">
        <div className="flex items-center gap-2">
          <Switch
            checked={p.showOrg !== false}
            onCheckedChange={(c) => patchProps({ showOrg: c })}
          />
          <span className="text-xs text-muted-foreground">
            {p.showOrg !== false ? "显示所属部门" : "仅显示姓名"}
          </span>
        </div>
      </CfgField>

      <Separator />
      <CfgField label="默认值模式">
        <Select
          value={defaultValueMode}
          onValueChange={(m) => {
            const mode = m as NonNullable<UserSelectorProps["defaultValueMode"]>;
            onChange({
              props: { ...field.props, defaultValueMode: mode },
              ...(mode !== "STATIC" ? { defaultValue: [] } : {}),
            });
          }}
        >
          <SelectTrigger className="h-8">
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper">
            <SelectItem value="NONE">无默认值</SelectItem>
            <SelectItem value="STATIC">固定默认值</SelectItem>
            <SelectItem value="CURRENT_USER">当前登录人</SelectItem>
          </SelectContent>
        </Select>
      </CfgField>

      {defaultValueMode === "STATIC" && (
        <CfgField label="静态默认值">
          <UserSelectorControl
            field={field}
            value={field.defaultValue}
            onChange={(v) => onChange({ defaultValue: v })}
            scene="design-default"
          />
        </CfgField>
      )}
    </>
  );
}

// ---- 3. 部门 + 人员联动选择器（ORG_USER_SELECTOR）属性面板 ----
export function OrgUserSelectorConfigPanel({ field, onChange }: CustomFieldConfigProps) {
  const p = (field.props ?? {}) as OrgUserSelectorProps;
  const patchProps = (next: Partial<OrgUserSelectorProps>) =>
    onChange({ props: { ...field.props, ...next } });

  const orgMultiple = p.orgMultiple === true;
  const userMultiple = p.userMultiple === true;
  const defaultValueMode = p.defaultValueMode ?? "NONE";

  return (
    <>
      <Separator />
      <div className="text-xs font-medium text-muted-foreground">部门人员联动配置</div>

      <CfgField label="部门支持多选">
        <div className="flex items-center gap-2">
          <Switch
            checked={orgMultiple}
            onCheckedChange={(c) => {
              const cur = normalizeOrgUserValue(field.defaultValue);
              onChange({
                props: {
                  ...field.props,
                  orgMultiple: c,
                  ...(!c ? { orgMinCount: null, orgMaxCount: null } : {}),
                },
                ...(!c && cur.orgIds.length > 1
                  ? { defaultValue: { ...cur, orgIds: cur.orgIds.slice(0, 1) } }
                  : {}),
              });
            }}
          />
          <span className="text-xs text-muted-foreground">{orgMultiple ? "多选" : "单选"}</span>
        </div>
      </CfgField>

      {orgMultiple && (
        <div className="grid grid-cols-2 gap-2">
          <CfgField label="部门最少选">
            <Input
              type="number"
              min={0}
              value={p.orgMinCount ?? ""}
              onChange={(e) => patchProps({ orgMinCount: parseNullableInt(e.target.value) })}
              placeholder="不限"
              className="h-8"
            />
          </CfgField>
          <CfgField label="部门最多选">
            <Input
              type="number"
              min={1}
              value={p.orgMaxCount ?? ""}
              onChange={(e) => patchProps({ orgMaxCount: parseNullableInt(e.target.value) })}
              placeholder="不限"
              className="h-8"
            />
          </CfgField>
        </div>
      )}

      <CfgField label="人员支持多选">
        <div className="flex items-center gap-2">
          <Switch
            checked={userMultiple}
            onCheckedChange={(c) => {
              const cur = normalizeOrgUserValue(field.defaultValue);
              onChange({
                props: {
                  ...field.props,
                  userMultiple: c,
                  ...(!c ? { userMinCount: null, userMaxCount: null } : {}),
                },
                ...(!c && cur.userIds.length > 1
                  ? { defaultValue: { ...cur, userIds: cur.userIds.slice(0, 1) } }
                  : {}),
              });
            }}
          />
          <span className="text-xs text-muted-foreground">{userMultiple ? "多选" : "单选"}</span>
        </div>
      </CfgField>

      {userMultiple && (
        <div className="grid grid-cols-2 gap-2">
          <CfgField label="人员最少选">
            <Input
              type="number"
              min={0}
              value={p.userMinCount ?? ""}
              onChange={(e) => patchProps({ userMinCount: parseNullableInt(e.target.value) })}
              placeholder="不限"
              className="h-8"
            />
          </CfgField>
          <CfgField label="人员最多选">
            <Input
              type="number"
              min={1}
              value={p.userMaxCount ?? ""}
              onChange={(e) => patchProps({ userMaxCount: parseNullableInt(e.target.value) })}
              placeholder="不限"
              className="h-8"
            />
          </CfgField>
        </div>
      )}

      <RootOrgConfig
        value={p.rootOrgId}
        onChange={(rootOrgId) => patchProps({ rootOrgId })}
      />

      <CfgField label="包含下级子部门成员">
        <div className="flex items-center gap-2">
          <Switch
            checked={p.includeSubOrg !== false}
            onCheckedChange={(c) => patchProps({ includeSubOrg: c })}
          />
          <span className="text-xs text-muted-foreground">
            {p.includeSubOrg !== false ? "含下级部门成员" : "仅直属部门成员"}
          </span>
        </div>
      </CfgField>

      <CfgField label="排除虚拟根节点">
        <div className="flex items-center gap-2">
          <Switch
            checked={p.excludeVirtualRoot !== false}
            onCheckedChange={(c) => patchProps({ excludeVirtualRoot: c })}
          />
          <span className="text-xs text-muted-foreground">
            {p.excludeVirtualRoot !== false ? "禁止选中「全部」" : "允许选中「全部」"}
          </span>
        </div>
      </CfgField>

      <CfgField label="必填时需同时选部门与人员">
        <div className="flex items-center gap-2">
          <Switch
            checked={p.requireBoth !== false}
            onCheckedChange={(c) => patchProps({ requireBoth: c })}
          />
          <span className="text-xs text-muted-foreground">
            {p.requireBoth !== false ? "两者均须非空" : "至少选一项即可"}
          </span>
        </div>
      </CfgField>

      <CfgField label="切换部门自动清理失效人员">
        <div className="flex items-center gap-2">
          <Switch
            checked={p.autoClearUserOnOrgChange !== false}
            onCheckedChange={(c) => patchProps({ autoClearUserOnOrgChange: c })}
          />
          <span className="text-xs text-muted-foreground">
            {p.autoClearUserOnOrgChange !== false ? "精准剔除不再归属的人员" : "保留已选人员"}
          </span>
        </div>
      </CfgField>

      <CfgField label="提交强校验部门人员归属">
        <div className="flex items-center gap-2">
          <Switch
            checked={p.validateRelation !== false}
            onCheckedChange={(c) => patchProps({ validateRelation: c })}
          />
          <span className="text-xs text-muted-foreground">
            {p.validateRelation !== false ? "后端校验人员须属所选部门" : "不校验归属"}
          </span>
        </div>
      </CfgField>

      <Separator />
      <CfgField label="默认值模式">
        <Select
          value={defaultValueMode}
          onValueChange={(m) => {
            const mode = m as NonNullable<OrgUserSelectorProps["defaultValueMode"]>;
            onChange({
              props: { ...field.props, defaultValueMode: mode },
              ...(mode !== "STATIC"
                ? { defaultValue: { orgIds: [], userIds: [] } }
                : {}),
            });
          }}
        >
          <SelectTrigger className="h-8">
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper">
            <SelectItem value="NONE">无默认值</SelectItem>
            <SelectItem value="STATIC">固定默认值</SelectItem>
            <SelectItem value="CURRENT_USER_AND_ORG">当前登录人及其所属部门</SelectItem>
          </SelectContent>
        </Select>
      </CfgField>

      {defaultValueMode === "STATIC" && (
        <CfgField label="静态默认值">
          <OrgUserSelectorControl
            field={field}
            value={field.defaultValue}
            onChange={(v) => onChange({ defaultValue: v })}
            scene="design-default"
          />
        </CfgField>
      )}
    </>
  );
}

// 未知 customType 的只读属性降级面板（原样保留 props，避免编辑保存丢失）。
export function UnknownCustomConfigPanel({ field }: CustomFieldConfigProps) {
  return (
    <>
      <Separator />
      <div className="rounded-md border border-dashed bg-muted/30 p-2.5 text-xs text-muted-foreground">
        <p className="font-medium text-foreground">
          未知自定义组件（{field.customType || "未指定"}）
        </p>
        <p className="mt-1">
          当前前端版本未注册该组件配置面板，原有扩展配置已保留且不会在保存时丢失。
        </p>
      </div>
    </>
  );
}
