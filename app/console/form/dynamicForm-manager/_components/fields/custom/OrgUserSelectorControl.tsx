"use client";

import { useMemo, useRef } from "react";
import { useUser } from "@/hooks/useUser";
import { isOrgInScope, useOrgTreeIndex } from "@/lib/org-tree";
import type {
  OrgUserDisplayValue,
  OrgUserSelectorProps,
  OrgUserValue,
  UserDisplayItem,
} from "@/types";
import { toNumberArray } from "./OrgSelectorControl";
import { OrgPicker } from "./OrgPicker";
import { UserPicker } from "./UserPicker";
import type { CustomFieldControlProps } from "./types";

export function normalizeOrgUserValue(v: unknown): OrgUserValue {
  if (v && typeof v === "object" && !Array.isArray(v)) {
    const obj = v as Record<string, unknown>;
    return {
      orgIds: toNumberArray(obj.orgIds),
      userIds: toNumberArray(obj.userIds),
    };
  }
  return { orgIds: [], userIds: [] };
}

export function OrgUserSelectorControl({
  field,
  value,
  onChange,
  displayValue,
  disabled,
  scene,
}: CustomFieldControlProps) {
  const { user } = useUser();
  const props = (field.props ?? {}) as OrgUserSelectorProps;
  const { orgIds, userIds } = useMemo(() => normalizeOrgUserValue(value), [value]);

  const dv =
    displayValue && typeof displayValue === "object" && !Array.isArray(displayValue)
      ? (displayValue as Partial<OrgUserDisplayValue>)
      : undefined;

  // 记录已选人员的元数据（含 orgIds），供 autoClearUserOnOrgChange 精准保留仍归属新部门范围的人员。
  const userMetaRef = useRef<Map<number, UserDisplayItem>>(new Map());
  // 合并最新 displayValue.users 到查找表（纯读用，不触发 re-render）。
  const getUserMeta = (uid: number): UserDisplayItem | undefined => {
    const fromRef = userMetaRef.current.get(uid);
    if (fromRef) return fromRef;
    return dv?.users?.find((u) => u.id === uid);
  };

  const userOrgIds = useMemo(
    () =>
      (user?.orgs ?? [])
        .map((o) => o.id)
        .filter((id): id is number => typeof id === "number"),
    [user?.orgs],
  );

  const includeSubOrg = props.includeSubOrg !== false;
  const autoClear = props.autoClearUserOnOrgChange !== false;
  const relaxScope = scene === "design-default" || scene === "condition";

  // 仅在编辑态启用组织树索引，供精准过滤已选人员归属。
  const { index } = useOrgTreeIndex(!disabled && autoClear);

  function handleMetaHydrated(items: UserDisplayItem[]) {
    for (const item of items) {
      userMetaRef.current.set(item.id, item);
    }
  }

  function handleOrgChange(nextOrgIds: number[]) {
    let nextUserIds = userIds;
    if (autoClear && userIds.length > 0) {
      if (nextOrgIds.length === 0) {
        nextUserIds = [];
      } else {
        const nextOrgSet = new Set(nextOrgIds);
        const isSuperset = orgIds.every((id) => nextOrgSet.has(id));
        nextUserIds = userIds.filter((uid) => {
          const meta = getUserMeta(uid);
          if (!meta) return isSuperset;
          const uOrgs = meta.orgIds;
          if (!uOrgs || uOrgs.length === 0 || meta.deleted) return false;
          return uOrgs.some((oid) =>
            isOrgInScope(oid, nextOrgIds, includeSubOrg, index.parentMap),
          );
        });
      }
    }
    onChange({ orgIds: nextOrgIds, userIds: nextUserIds });
  }

  function handleUserChange(nextUserIds: number[], items: UserDisplayItem[]) {
    handleMetaHydrated(items);
    onChange({ orgIds, userIds: nextUserIds });
  }

  return (
    <div className="grid gap-2 sm:grid-cols-2">
      <div className="flex flex-col gap-1">
        <span className="text-[11px] text-muted-foreground">部门</span>
        <OrgPicker
          value={orgIds}
          onChange={handleOrgChange}
          multiple={props.orgMultiple === true}
          checkStrictly
          rootOrgId={props.rootOrgId ?? -1}
          userOrgIds={userOrgIds}
          excludeVirtualRoot={props.excludeVirtualRoot !== false}
          showFullPath
          relaxScope={relaxScope}
          displayItems={dv?.orgs}
          placeholder={props.orgMultiple ? "请选择部门（可多选）" : "请选择部门"}
          disabled={disabled}
        />
      </div>
      <div className="flex flex-col gap-1">
        <span className="text-[11px] text-muted-foreground">人员</span>
        <UserPicker
          value={userIds}
          onChange={handleUserChange}
          onMetaHydrated={handleMetaHydrated}
          multiple={props.userMultiple === true}
          scopeType="ORG"
          scopeIds={orgIds}
          includeSubOrg={includeSubOrg}
          showOrg
          relaxScope={false}
          displayItems={dv?.users}
          placeholder={props.userMultiple ? "请选择人员（可多选）" : "请选择人员"}
          blockedHint={!disabled && orgIds.length === 0 ? "请先选择部门" : undefined}
          disabled={disabled}
        />
      </div>
    </div>
  );
}
