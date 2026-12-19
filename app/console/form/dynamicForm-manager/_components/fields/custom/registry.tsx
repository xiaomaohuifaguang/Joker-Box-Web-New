"use client";

import type { ReactNode } from "react";
import { randomId } from "@/lib/utils";
import type {
  DemoPurchaseCurrency,
  DynamicFormField,
  FieldTypeDescriptor,
} from "@/types";
import { OrgSelectorControl } from "./OrgSelectorControl";
import { UserSelectorControl } from "./UserSelectorControl";
import { OrgUserSelectorControl } from "./OrgUserSelectorControl";
import { DemoCompanyCardControl } from "./DemoCompanyCardControl";
import {
  DemoPurchaseItemsControl,
  emptyPurchaseValue,
} from "./DemoPurchaseItemsControl";
import { UnknownCustomControl } from "./UnknownCustomControl";
import {
  OrgSelectorConfigPanel,
  OrgUserSelectorConfigPanel,
  UnknownCustomConfigPanel,
  UserSelectorConfigPanel,
} from "./CustomConfigPanels";
import {
  DemoCompanyCardConfigPanel,
  DemoPurchaseItemsConfigPanel,
} from "./DemoConfigPanels";
import type {
  CustomFieldConfigProps,
  CustomFieldControlProps,
  CustomFieldMeta,
} from "./types";

// 前端已注册的自定义组件注册表（按 customType 索引）。
export const CUSTOM_FIELD_REGISTRY: Record<string, CustomFieldMeta> = {
  ORG_SELECTOR: {
    customType: "ORG_SELECTOR",
    label: "部门选择器",
    defaultProps: () => ({
      multiple: false,
      minCount: null,
      maxCount: null,
      checkStrictly: true,
      rootOrgId: -1,
      excludeVirtualRoot: true,
      showFullPath: true,
      defaultValueMode: "NONE",
    }),
    defaultValue: () => [],
    emptyValue: () => [],
    Control: OrgSelectorControl,
    ConfigPanel: OrgSelectorConfigPanel,
  },
  USER_SELECTOR: {
    customType: "USER_SELECTOR",
    label: "人员选择器",
    defaultProps: () => ({
      multiple: false,
      minCount: null,
      maxCount: null,
      scopeType: "ALL",
      scopeIds: [],
      includeSubOrg: true,
      defaultValueMode: "NONE",
      showOrg: true,
    }),
    defaultValue: () => [],
    emptyValue: () => [],
    Control: UserSelectorControl,
    ConfigPanel: UserSelectorConfigPanel,
  },
  ORG_USER_SELECTOR: {
    customType: "ORG_USER_SELECTOR",
    label: "部门人员联动选择器",
    defaultProps: () => ({
      orgMultiple: false,
      orgMinCount: null,
      orgMaxCount: null,
      userMultiple: false,
      userMinCount: null,
      userMaxCount: null,
      includeSubOrg: true,
      rootOrgId: -1,
      excludeVirtualRoot: true,
      requireBoth: true,
      autoClearUserOnOrgChange: true,
      validateRelation: true,
      defaultValueMode: "NONE",
    }),
    defaultValue: () => ({ orgIds: [], userIds: [] }),
    emptyValue: () => ({ orgIds: [], userIds: [] }),
    Control: OrgUserSelectorControl,
    ConfigPanel: OrgUserSelectorConfigPanel,
  },
  DEMO_COMPANY_CARD: {
    customType: "DEMO_COMPANY_CARD",
    label: "企业信用查询卡片（Demo）",
    defaultProps: () => ({
      allowManualInput: false,
      minCreditScore: null,
      blockRiskLevels: [],
      showRiskTags: true,
      showRegisteredCapital: true,
    }),
    defaultValue: () => null,
    emptyValue: () => null,
    Control: DemoCompanyCardControl,
    ConfigPanel: DemoCompanyCardConfigPanel,
  },
  DEMO_PURCHASE_ITEMS: {
    customType: "DEMO_PURCHASE_ITEMS",
    label: "采购明细报价表（Demo）",
    defaultProps: () => ({
      currency: "CNY",
      minRows: null,
      maxRows: 20,
      maxTotalAmount: null,
      allowCustomItem: true,
      allowDiscount: false,
    }),
    defaultValue: () => null,
    emptyValue: (f) => {
      const c = f.props?.currency;
      const currency: DemoPurchaseCurrency =
        c === "USD" || c === "EUR" || c === "CNY" ? c : "CNY";
      return emptyPurchaseValue(currency);
    },
    Control: DemoPurchaseItemsControl,
    ConfigPanel: DemoPurchaseItemsConfigPanel,
  },
};

export function getCustomFieldMeta(customType?: string | null): CustomFieldMeta | undefined {
  if (!customType) return undefined;
  return CUSTOM_FIELD_REGISTRY[customType];
}

// 获取 CUSTOM 字段清空提交时的规范空值（未注册 customType 兜底返回 null）。
export function getCustomEmptyValue(field: DynamicFormField): unknown {
  const meta = getCustomFieldMeta(field.customType);
  return meta ? meta.emptyValue(field) : null;
}

// 静态分发渲染自定义组件（避开 react-hooks/static-components 告警）。
export function renderCustomFieldControl(props: CustomFieldControlProps): ReactNode {
  switch (props.field.customType) {
    case "ORG_SELECTOR":
      return <OrgSelectorControl {...props} />;
    case "USER_SELECTOR":
      return <UserSelectorControl {...props} />;
    case "ORG_USER_SELECTOR":
      return <OrgUserSelectorControl {...props} />;
    case "DEMO_COMPANY_CARD":
      return <DemoCompanyCardControl {...props} />;
    case "DEMO_PURCHASE_ITEMS":
      return <DemoPurchaseItemsControl {...props} />;
    default:
      return <UnknownCustomControl {...props} />;
  }
}

// 静态分发渲染自定义组件属性面板（避开 react-hooks/static-components 告警）。
export function renderCustomFieldConfigPanel(props: CustomFieldConfigProps): ReactNode {
  switch (props.field.customType) {
    case "ORG_SELECTOR":
      return <OrgSelectorConfigPanel {...props} />;
    case "USER_SELECTOR":
      return <UserSelectorConfigPanel {...props} />;
    case "ORG_USER_SELECTOR":
      return <OrgUserSelectorConfigPanel {...props} />;
    case "DEMO_COMPANY_CARD":
      return <DemoCompanyCardConfigPanel {...props} />;
    case "DEMO_PURCHASE_ITEMS":
      return <DemoPurchaseItemsConfigPanel {...props} />;
    default:
      return <UnknownCustomConfigPanel {...props} />;
  }
}

// 新建自定义字段：优先合并后端 descriptor.defaultProps 与本地注册表默认配置。
export function createCustomField(
  customType: string,
  sort: number,
  descriptor?: FieldTypeDescriptor,
): DynamicFormField {
  const meta = getCustomFieldMeta(customType);
  const label = descriptor?.label || meta?.label || customType;
  const props = {
    ...(meta?.defaultProps() ?? {}),
    ...(descriptor?.defaultProps ?? {}),
  };
  return {
    fieldId: randomId(),
    title: label,
    type: "CUSTOM",
    customType,
    required: "0",
    span: 24,
    sort,
    defaultValue: meta?.defaultValue() ?? null,
    props,
  };
}
