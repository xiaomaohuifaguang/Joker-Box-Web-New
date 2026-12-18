"use client";

import { useMemo } from "react";
import type { UserDisplayItem, UserSelectorProps } from "@/types";
import { toNumberArray } from "./OrgSelectorControl";
import { UserPicker } from "./UserPicker";
import type { CustomFieldControlProps } from "./types";

export function UserSelectorControl({
  field,
  value,
  onChange,
  displayValue,
  disabled,
  scene,
}: CustomFieldControlProps) {
  const props = (field.props ?? {}) as UserSelectorProps;
  const ids = useMemo(() => toNumberArray(value), [value]);
  const displayItems = Array.isArray(displayValue)
    ? (displayValue as UserDisplayItem[])
    : undefined;
  const relaxScope = scene === "design-default" || scene === "condition";

  return (
    <UserPicker
      value={ids}
      onChange={(next) => onChange(next)}
      multiple={props.multiple === true}
      scopeType={props.scopeType ?? "ALL"}
      scopeIds={Array.isArray(props.scopeIds) ? props.scopeIds : []}
      includeSubOrg={props.includeSubOrg !== false}
      showOrg={props.showOrg !== false}
      relaxScope={relaxScope}
      displayItems={displayItems}
      placeholder={field.placeholder}
      disabled={disabled}
    />
  );
}
