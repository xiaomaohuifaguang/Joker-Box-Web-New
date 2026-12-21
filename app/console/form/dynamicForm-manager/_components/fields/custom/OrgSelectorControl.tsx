"use client";

import { useMemo } from "react";
import { useUser } from "@/hooks/useUser";
import type { OrgDisplayItem, OrgSelectorProps } from "@/types";
import { OrgPicker } from "./OrgPicker";
import type { CustomFieldControlProps } from "./types";

export function toNumberArray(v: unknown): number[] {
  const out = new Set<number>();
  if (Array.isArray(v)) {
    for (const x of v) {
      if (typeof x === "number") {
        if (Number.isInteger(x)) out.add(x);
      } else if (typeof x === "string" && x.trim() !== "") {
        const n = Number(x.trim());
        if (Number.isInteger(n)) out.add(n);
      }
    }
    return Array.from(out);
  }
  if (typeof v === "number" && Number.isInteger(v)) return [v];
  if (typeof v === "string" && v.trim() !== "") {
    const n = Number(v.trim());
    if (Number.isInteger(n)) return [n];
  }
  return [];
}

export function OrgSelectorControl({
  field,
  value,
  onChange,
  displayValue,
  disabled,
  scene,
}: CustomFieldControlProps) {
  const { user } = useUser();
  const props = (field.props ?? {}) as OrgSelectorProps;
  const ids = useMemo(() => toNumberArray(value), [value]);
  const displayItems = Array.isArray(displayValue)
    ? (displayValue as OrgDisplayItem[])
    : undefined;
  const userOrgIds = useMemo(
    () =>
      (user?.orgs ?? [])
        .map((o) => o.id)
        .filter((id): id is number => typeof id === "number"),
    [user?.orgs],
  );
  const relaxScope = scene === "design-default" || scene === "condition";

  return (
    <OrgPicker
      value={ids}
      onChange={(next) => onChange(next)}
      multiple={props.multiple === true}
      checkStrictly={props.checkStrictly !== false}
      rootOrgId={props.rootOrgId ?? -1}
      userOrgIds={userOrgIds}
      excludeVirtualRoot={props.excludeVirtualRoot !== false}
      showFullPath={props.showFullPath !== false}
      relaxScope={relaxScope}
      displayItems={displayItems}
      placeholder={field.placeholder}
      disabled={disabled}
    />
  );
}
