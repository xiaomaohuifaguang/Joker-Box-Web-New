"use client";

import { useEffect, useMemo, useState } from "react";
import { getDynamicFormFieldTypes } from "@/lib/api/dynamicForm";
import { getToken } from "@/lib/auth";
import type {
  ComparableDimension,
  DynamicFormField,
  DynamicFormFieldType,
  DynamicFormLinkageActionType,
  FieldTypeDescriptor,
} from "@/types";

const BASE_ACTIONS: DynamicFormLinkageActionType[] = [
  "SHOW",
  "HIDE",
  "REQUIRED",
  "DISABLED",
  "ENABLED",
  "SET_SPAN",
  "VALUE",
];

const TEXT_ACTIONS: DynamicFormLinkageActionType[] = [...BASE_ACTIONS, "SET_PATTERN"];
const OPTION_ACTIONS: DynamicFormLinkageActionType[] = [...BASE_ACTIONS, "OPTION"];

// 内置兜底元数据（与后端 GET /dynamicForm/fieldTypes 契约对齐，接口未返回或离线时兜底）。
const FALLBACK_FIELD_DESCRIPTORS: FieldTypeDescriptor[] = [
  {
    type: "INPUT",
    customType: null,
    category: "BASIC",
    label: "单行文本",
    supportedLinkageActions: TEXT_ACTIONS,
    comparableDimensions: [
      { subKey: "", label: "值", valueType: "STRING", operators: ["EQ", "NE", "REGEX", "EMPTY", "NOT_EMPTY"] },
    ],
  },
  {
    type: "TEXTAREA",
    customType: null,
    category: "BASIC",
    label: "多行文本",
    supportedLinkageActions: TEXT_ACTIONS,
    comparableDimensions: [
      { subKey: "", label: "值", valueType: "STRING", operators: ["EQ", "NE", "REGEX", "EMPTY", "NOT_EMPTY"] },
    ],
  },
  {
    type: "NUMBER",
    customType: null,
    category: "BASIC",
    label: "数字",
    supportedLinkageActions: BASE_ACTIONS,
    comparableDimensions: [
      { subKey: "", label: "值", valueType: "NUMBER", operators: ["EQ", "NE", "GT", "LT", "GE", "LE", "EMPTY", "NOT_EMPTY"] },
    ],
  },
  {
    type: "SWITCH",
    customType: null,
    category: "BASIC",
    label: "开关",
    supportedLinkageActions: BASE_ACTIONS,
    comparableDimensions: [
      { subKey: "", label: "值", valueType: "BOOLEAN", operators: ["EQ", "NE", "EMPTY", "NOT_EMPTY"] },
    ],
  },
  {
    type: "SLIDER",
    customType: null,
    category: "BASIC",
    label: "滑块",
    supportedLinkageActions: BASE_ACTIONS,
    comparableDimensions: [
      { subKey: "", label: "值", valueType: "NUMBER", operators: ["EQ", "NE", "GT", "LT", "GE", "LE", "EMPTY", "NOT_EMPTY"] },
    ],
  },
  {
    type: "RATE",
    customType: null,
    category: "BASIC",
    label: "评分",
    supportedLinkageActions: BASE_ACTIONS,
    comparableDimensions: [
      { subKey: "", label: "值", valueType: "NUMBER", operators: ["EQ", "NE", "GT", "LT", "GE", "LE", "EMPTY", "NOT_EMPTY"] },
    ],
  },
  {
    type: "COLOR",
    customType: null,
    category: "BASIC",
    label: "颜色",
    supportedLinkageActions: BASE_ACTIONS,
    comparableDimensions: [
      { subKey: "", label: "值", valueType: "STRING", operators: ["EQ", "NE", "EMPTY", "NOT_EMPTY"] },
    ],
  },
  {
    type: "SELECT",
    customType: null,
    category: "BASIC",
    label: "下拉单选",
    supportedLinkageActions: OPTION_ACTIONS,
    comparableDimensions: [
      { subKey: "", label: "值", valueType: "OPTION_SINGLE", operators: ["EQ", "NE", "IN", "NOT_IN", "EMPTY", "NOT_EMPTY"] },
    ],
  },
  {
    type: "MULTISELECT",
    customType: null,
    category: "BASIC",
    label: "下拉多选",
    supportedLinkageActions: OPTION_ACTIONS,
    comparableDimensions: [
      { subKey: "", label: "值", valueType: "OPTION_MULTI", operators: ["EQ", "NE", "IN", "NOT_IN", "EMPTY", "NOT_EMPTY"] },
    ],
  },
  {
    type: "RADIO",
    customType: null,
    category: "BASIC",
    label: "单选框",
    supportedLinkageActions: OPTION_ACTIONS,
    comparableDimensions: [
      { subKey: "", label: "值", valueType: "OPTION_SINGLE", operators: ["EQ", "NE", "IN", "NOT_IN", "EMPTY", "NOT_EMPTY"] },
    ],
  },
  {
    type: "CHECKBOX",
    customType: null,
    category: "BASIC",
    label: "多选框",
    supportedLinkageActions: OPTION_ACTIONS,
    comparableDimensions: [
      { subKey: "", label: "值", valueType: "OPTION_MULTI", operators: ["EQ", "NE", "IN", "NOT_IN", "EMPTY", "NOT_EMPTY"] },
    ],
  },
  {
    type: "CASCADER",
    customType: null,
    category: "BASIC",
    label: "级联选择",
    supportedLinkageActions: OPTION_ACTIONS,
    comparableDimensions: [
      { subKey: "", label: "值", valueType: "CASCADER_PATH", operators: ["EQ", "NE", "IN", "NOT_IN", "EMPTY", "NOT_EMPTY"] },
    ],
  },
  {
    type: "MULTICASCADER",
    customType: null,
    category: "BASIC",
    label: "级联多选",
    supportedLinkageActions: OPTION_ACTIONS,
    comparableDimensions: [
      { subKey: "", label: "值", valueType: "CASCADER_MULTI_PATH", operators: ["EQ", "NE", "IN", "NOT_IN", "EMPTY", "NOT_EMPTY"] },
    ],
  },
  {
    type: "DATE",
    customType: null,
    category: "BASIC",
    label: "日期",
    supportedLinkageActions: BASE_ACTIONS,
    comparableDimensions: [
      { subKey: "", label: "值", valueType: "DATE", operators: ["EQ", "NE", "REGEX", "EMPTY", "NOT_EMPTY"] },
    ],
  },
  {
    type: "TIME",
    customType: null,
    category: "BASIC",
    label: "时间",
    supportedLinkageActions: BASE_ACTIONS,
    comparableDimensions: [
      { subKey: "", label: "值", valueType: "TIME", operators: ["EQ", "NE", "REGEX", "EMPTY", "NOT_EMPTY"] },
    ],
  },
  {
    type: "DATETIME",
    customType: null,
    category: "BASIC",
    label: "日期时间",
    supportedLinkageActions: BASE_ACTIONS,
    comparableDimensions: [
      { subKey: "", label: "值", valueType: "DATETIME", operators: ["EQ", "NE", "REGEX", "EMPTY", "NOT_EMPTY"] },
    ],
  },
  {
    type: "DATERANGE",
    customType: null,
    category: "BASIC",
    label: "日期范围",
    supportedLinkageActions: BASE_ACTIONS,
    comparableDimensions: [
      { subKey: "", label: "值", valueType: "DATE_RANGE", operators: ["EMPTY", "NOT_EMPTY"] },
    ],
  },
  {
    type: "UPLOAD",
    customType: null,
    category: "BASIC",
    label: "上传",
    supportedLinkageActions: ["SHOW", "HIDE", "REQUIRED", "DISABLED", "ENABLED", "SET_SPAN"],
    comparableDimensions: [
      { subKey: "", label: "值", valueType: "FILE_LIST", operators: ["EMPTY", "NOT_EMPTY"] },
    ],
  },
  {
    type: "TABLE",
    customType: null,
    category: "BASIC",
    label: "动态表格",
    supportedLinkageActions: ["SHOW", "HIDE", "REQUIRED", "DISABLED", "ENABLED", "SET_SPAN"],
    comparableDimensions: [
      { subKey: "", label: "值", valueType: "TABLE_ROWS", operators: ["EMPTY", "NOT_EMPTY"] },
    ],
  },
  {
    type: "CUSTOM",
    customType: "ORG_SELECTOR",
    category: "CUSTOM",
    label: "部门选择器",
    defaultProps: {
      multiple: false,
      minCount: null,
      maxCount: null,
      checkStrictly: true,
      rootOrgId: -1,
      excludeVirtualRoot: true,
      showFullPath: true,
      defaultValueMode: "NONE",
    },
    supportedLinkageActions: BASE_ACTIONS,
    comparableDimensions: [
      {
        subKey: "",
        label: "所选部门",
        valueType: "ORG_ID_LIST",
        operators: ["EQ", "NE", "IN", "NOT_IN", "UNDER_ORG", "NOT_UNDER_ORG", "EMPTY", "NOT_EMPTY"],
      },
    ],
  },
  {
    type: "CUSTOM",
    customType: "USER_SELECTOR",
    category: "CUSTOM",
    label: "人员选择器",
    defaultProps: {
      multiple: false,
      minCount: null,
      maxCount: null,
      scopeType: "ALL",
      scopeIds: [],
      includeSubOrg: true,
      defaultValueMode: "NONE",
      showOrg: true,
    },
    supportedLinkageActions: BASE_ACTIONS,
    comparableDimensions: [
      {
        subKey: "",
        label: "所选人员",
        valueType: "USER_ID_LIST",
        operators: ["EQ", "NE", "IN", "NOT_IN", "CONTAINS_ALL", "EMPTY", "NOT_EMPTY"],
      },
    ],
  },
  {
    type: "CUSTOM",
    customType: "ORG_USER_SELECTOR",
    category: "CUSTOM",
    label: "部门人员联动选择器",
    defaultProps: {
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
    },
    supportedLinkageActions: BASE_ACTIONS,
    comparableDimensions: [
      { subKey: "", label: "整体值", valueType: "OBJECT", operators: ["EMPTY", "NOT_EMPTY"] },
      {
        subKey: "orgIds",
        label: "所选部门",
        valueType: "ORG_ID_LIST",
        operators: ["EQ", "NE", "IN", "NOT_IN", "UNDER_ORG", "NOT_UNDER_ORG", "EMPTY", "NOT_EMPTY"],
      },
      {
        subKey: "userIds",
        label: "所选人员",
        valueType: "USER_ID_LIST",
        operators: ["EQ", "NE", "IN", "NOT_IN", "CONTAINS_ALL", "EMPTY", "NOT_EMPTY"],
      },
    ],
  },
];

// 查找字段对应的元数据描述（按 type + customType 匹配；优先服务端列表，缺省回退内置表）。
export function findFieldDescriptor(
  descriptors: FieldTypeDescriptor[],
  type: DynamicFormFieldType,
  customType?: string | null,
): FieldTypeDescriptor | undefined {
  const match = (list: FieldTypeDescriptor[]) =>
    list.find((d) =>
      type === "CUSTOM"
        ? d.type === "CUSTOM" && d.customType === customType
        : d.type === type,
    );
  return match(descriptors) ?? match(FALLBACK_FIELD_DESCRIPTORS);
}

// 获取字段的可比较维度列表。
export function getFieldDimensions(
  field: DynamicFormField | undefined,
  descriptors: FieldTypeDescriptor[],
): ComparableDimension[] {
  if (!field) return [];
  const desc = findFieldDescriptor(descriptors, field.type, field.customType);
  if (desc?.comparableDimensions?.length) return desc.comparableDimensions;
  return [{ subKey: "", label: "值", valueType: "CUSTOM_ANY", operators: ["EMPTY", "NOT_EMPTY"] }];
}

// 获取字段作为联动目标时支持的动作集合。
export function getFieldSupportedActions(
  field: DynamicFormField | undefined,
  descriptors: FieldTypeDescriptor[],
): DynamicFormLinkageActionType[] {
  if (!field) return BASE_ACTIONS;
  const desc = findFieldDescriptor(descriptors, field.type, field.customType);
  if (desc?.supportedLinkageActions?.length) return desc.supportedLinkageActions;
  return BASE_ACTIONS;
}

// ---- 模块级元数据缓存（按 token 隔离，Promise 去重）----

let cachedToken: string | null = null;
let cachedDescriptors: FieldTypeDescriptor[] | null = null;
let inflight: Promise<FieldTypeDescriptor[]> | null = null;

async function loadDynamicFormFieldTypes(): Promise<FieldTypeDescriptor[]> {
  const token = getToken() ?? "";
  if (cachedToken === token && cachedDescriptors) return cachedDescriptors;
  if (cachedToken === token && inflight) return inflight;

  cachedToken = token;
  cachedDescriptors = null;
  inflight = getDynamicFormFieldTypes()
    .then((list) => {
      const result = list.length > 0 ? list : FALLBACK_FIELD_DESCRIPTORS;
      if (cachedToken === token) cachedDescriptors = result;
      return result;
    })
    .catch(() => FALLBACK_FIELD_DESCRIPTORS)
    .finally(() => {
      if (cachedToken === token) inflight = null;
    });
  return inflight;
}

export function useDynamicFormFieldTypes(enabled = true): {
  descriptors: FieldTypeDescriptor[];
  customDescriptors: FieldTypeDescriptor[];
  loading: boolean;
} {
  const token = getToken() ?? "";
  const hit = enabled && cachedToken === token ? cachedDescriptors : null;
  const [descriptors, setDescriptors] = useState<FieldTypeDescriptor[]>(
    () => hit ?? FALLBACK_FIELD_DESCRIPTORS,
  );
  const [loading, setLoading] = useState<boolean>(() => enabled && hit == null);
  const fetchKey = `${enabled ? 1 : 0}|${token}`;
  const [prevKey, setPrevKey] = useState(fetchKey);

  // enabled 由 false -> true 或登录态 token 切换时同步更新 loading 状态。
  if (prevKey !== fetchKey) {
    setPrevKey(fetchKey);
    if (enabled) {
      if (hit) {
        setDescriptors(hit);
        setLoading(false);
      } else {
        setLoading(true);
      }
    } else {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    loadDynamicFormFieldTypes()
      .then((list) => {
        if (!cancelled) setDescriptors(list);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [enabled, token]);

  const customDescriptors = useMemo(
    () =>
      descriptors.filter(
        (d) => d.type === "CUSTOM" && typeof d.customType === "string" && d.customType.length > 0,
      ),
    [descriptors],
  );

  return { descriptors, customDescriptors, loading };
}
