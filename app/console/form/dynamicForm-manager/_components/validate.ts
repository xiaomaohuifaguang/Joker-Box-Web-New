import type {
  DynamicFormField,
  OrgSelectorProps,
  OrgUserSelectorProps,
  UserSelectorProps,
} from "@/types";
import { isEmptyValue, type EffectiveFieldState } from "./linkage";
import { FIELD_REGISTRY } from "./fields/registry";
import { toNumberArray } from "./fields/custom/OrgSelectorControl";
import { normalizeOrgUserValue } from "./fields/custom/OrgUserSelectorControl";

function validateCustomField(field: DynamicFormField, value: unknown): string | null {
  const required = field.required === "1";

  if (field.customType === "ORG_SELECTOR" || field.customType === "USER_SELECTOR") {
    const p = (field.props ?? {}) as OrgSelectorProps & UserSelectorProps;
    const ids = toNumberArray(value);
    if (required && ids.length === 0) return `请选择${field.title}`;
    if (ids.length === 0) return null;
    if (p.multiple !== true) {
      if (ids.length > 1) return `${field.title}最多选择 1 项`;
      return null;
    }
    if (p.minCount != null && ids.length < p.minCount) {
      return `${field.title}至少选择 ${p.minCount} 项`;
    }
    if (p.maxCount != null && ids.length > p.maxCount) {
      return `${field.title}最多选择 ${p.maxCount} 项`;
    }
    return null;
  }

  if (field.customType === "ORG_USER_SELECTOR") {
    const p = (field.props ?? {}) as OrgUserSelectorProps;
    const { orgIds, userIds } = normalizeOrgUserValue(value);
    const requireBoth = p.requireBoth !== false;
    if (required) {
      if (requireBoth) {
        if (orgIds.length === 0 && userIds.length === 0) return `请选择${field.title}`;
        if (orgIds.length === 0) return `请选择${field.title}的部门`;
        if (userIds.length === 0) return `请选择${field.title}的人员`;
      } else if (orgIds.length === 0 && userIds.length === 0) {
        return `请至少选择${field.title}的部门或人员`;
      }
    }
    if (orgIds.length > 0) {
      if (p.orgMultiple !== true && orgIds.length > 1) {
        return `${field.title}最多选择 1 个部门`;
      }
      if (p.orgMultiple === true) {
        if (p.orgMinCount != null && orgIds.length < p.orgMinCount) {
          return `${field.title}至少选择 ${p.orgMinCount} 个部门`;
        }
        if (p.orgMaxCount != null && orgIds.length > p.orgMaxCount) {
          return `${field.title}最多选择 ${p.orgMaxCount} 个部门`;
        }
      }
    }
    if (userIds.length > 0) {
      if (p.userMultiple !== true && userIds.length > 1) {
        return `${field.title}最多选择 1 名人员`;
      }
      if (p.userMultiple === true) {
        if (p.userMinCount != null && userIds.length < p.userMinCount) {
          return `${field.title}至少选择 ${p.userMinCount} 名人员`;
        }
        if (p.userMaxCount != null && userIds.length > p.userMaxCount) {
          return `${field.title}最多选择 ${p.userMaxCount} 名人员`;
        }
      }
    }
    return null;
  }

  // 未知自定义组件：仅做基础判空校验。
  if (required && isEmptyValue(value)) return `请填写${field.title}`;
  return null;
}

// 预览/填报用前端校验：必填 / 长度 / 数值范围 / 正则 / 自定义组件约束。返回错误信息（null=通过）。
export function validateField(field: DynamicFormField, value: unknown): string | null {
  if (field.type === "CUSTOM") {
    return validateCustomField(field, value);
  }

  const meta = FIELD_REGISTRY[field.type];
  const isEmpty =
    value == null ||
    value === "" ||
    (Array.isArray(value) && value.length === 0);

  // 必填。
  if (field.required === "1" && isEmpty) {
    return `请填写${field.title}`;
  }
  if (isEmpty) return null; // 非必填且空 -> 跳过后续校验

  // 长度（文本类）。
  if (meta?.hasLength && typeof value === "string") {
    if (field.minLength != null && value.length < field.minLength) {
      return `${field.title}至少 ${field.minLength} 个字符`;
    }
    if (field.maxLength != null && value.length > field.maxLength) {
      return `${field.title}最多 ${field.maxLength} 个字符`;
    }
  }

  // 数值范围（NUMBER/SLIDER/RATE）。
  if (meta?.hasMinMax) {
    const n = Number(value);
    if (!Number.isNaN(n)) {
      if (field.min != null && n < field.min) return `${field.title}不能小于 ${field.min}`;
      if (field.max != null && n > field.max) return `${field.title}不能大于 ${field.max}`;
    }
  }

  // 正则（文本类）。
  if (meta?.hasPattern && field.pattern && typeof value === "string") {
    try {
      if (!new RegExp(field.pattern).test(value)) {
        return field.patternTips || `${field.title}格式不正确`;
      }
    } catch {
      // 非法正则表达式 -> 跳过（设计器侧问题，不算用户输入错）。
    }
  }

  // 日期范围：必填时两端都要填（控件允许只选一端）；结束不能早于开始（格式固定，字符串比较即可）。
  if (field.type === "DATERANGE" && Array.isArray(value)) {
    const [start, end] = value as [unknown, unknown];
    const s = typeof start === "string" ? start : "";
    const e = typeof end === "string" ? end : "";
    if (field.required === "1" && (s === "" || e === "")) {
      return `请完整填写${field.title}（起止日期）`;
    }
    if (s !== "" && e !== "" && e < s) {
      return `${field.title}结束日期不能早于开始日期`;
    }
  }

  return null;
}

// 按联动后的有效状态校验：required/pattern 取有效状态（覆盖字段原配置）。
export function validateFieldState(
  field: DynamicFormField,
  state: EffectiveFieldState,
  value: unknown,
): string | null {
  return validateField({ ...field, required: state.required, pattern: state.pattern }, value);
}
