import type {
  DemoCompanyCardProps,
  DemoPurchaseCurrency,
  DemoPurchaseItemsProps,
  DynamicFormField,
  OrgSelectorProps,
  OrgUserSelectorProps,
  UserSelectorProps,
} from "@/types";
import { isEmptyValue, type EffectiveFieldState } from "./linkage";
import { FIELD_REGISTRY } from "./fields/registry";
import { toNumberArray } from "./fields/custom/OrgSelectorControl";
import { normalizeOrgUserValue } from "./fields/custom/OrgUserSelectorControl";
import { normalizeCompanySnapshot } from "./fields/custom/DemoCompanyCardControl";
import { normalizePurchaseValue } from "./fields/custom/DemoPurchaseItemsControl";

const RISK_LABEL_MAP: Record<string, string> = {
  LOW: "低风险",
  MEDIUM: "中风险",
  HIGH: "高风险",
};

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

  if (field.customType === "DEMO_COMPANY_CARD") {
    const p = (field.props ?? {}) as DemoCompanyCardProps;
    const snap = normalizeCompanySnapshot(value);
    if (!snap) {
      return required ? `请选择或填写${field.title}` : null;
    }
    if (p.allowManualInput !== true) {
      if (!snap.creditCode || !snap.verified) {
        return `${field.title}需通过查询核验选择权威企业`;
      }
    } else if (!snap.verified) {
      const name = snap.companyName?.trim() ?? "";
      if (!name) return `请填写${field.title}的企业名称`;
      if (name.length > 64) return `${field.title}企业名称最多 64 个字符`;
    }
    if (p.minCreditScore != null) {
      if (snap.creditScore == null) {
        return `${field.title}要求企业信用分不低于 ${p.minCreditScore}，请通过查询核验选择权威企业`;
      }
      if (snap.creditScore < p.minCreditScore) {
        return `${field.title}信用分（${snap.creditScore}）低于最低要求（${p.minCreditScore}）`;
      }
    }
    const blocked = Array.isArray(p.blockRiskLevels) ? p.blockRiskLevels : [];
    if (blocked.length > 0 && snap.riskLevel != null && blocked.includes(snap.riskLevel)) {
      return `${field.title}风险等级为「${RISK_LABEL_MAP[snap.riskLevel] ?? snap.riskLevel}」，禁止提交`;
    }
    return null;
  }

  if (field.customType === "DEMO_PURCHASE_ITEMS") {
    const p = (field.props ?? {}) as DemoPurchaseItemsProps;
    const currency: DemoPurchaseCurrency = p.currency ?? "CNY";
    const data = normalizePurchaseValue(value, currency);
    if (data.items.length === 0) {
      return required ? `请至少添加 1 条${field.title}明细` : null;
    }
    if (p.minRows != null && data.items.length < p.minRows) {
      return `${field.title}至少需要 ${p.minRows} 条明细`;
    }
    if (p.maxRows != null && data.items.length > p.maxRows) {
      return `${field.title}最多允许 ${p.maxRows} 条明细`;
    }
    for (let i = 0; i < data.items.length; i++) {
      const row = data.items[i];
      const idx = i + 1;
      if (p.allowCustomItem === false && !row.skuCode) {
        return `${field.title}第 ${idx} 行必须从集采目录选品`;
      }
      const name = row.itemName.trim();
      if (!name) return `请填写${field.title}第 ${idx} 行品名`;
      if (name.length > 64) return `${field.title}第 ${idx} 行品名最多 64 个字符`;
      if (!Number.isInteger(row.quantity) || row.quantity < 1) {
        return `${field.title}第 ${idx} 行数量必须为正整数`;
      }
      if (!Number.isFinite(row.unitPrice) || row.unitPrice < 0) {
        return `${field.title}第 ${idx} 行单价不能为负数`;
      }
      if (
        p.allowDiscount === true &&
        (!Number.isFinite(row.discountRate) || row.discountRate <= 0 || row.discountRate > 1)
      ) {
        return `${field.title}第 ${idx} 行折扣率需在 0.01 ~ 1.00 之间`;
      }
    }
    if (p.maxTotalAmount != null && data.totalAmount > p.maxTotalAmount) {
      return `${field.title}总金额（${data.totalAmount.toFixed(2)}）超出上限（${p.maxTotalAmount}）`;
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

  if (field.required === "1" && isEmpty) {
    return `请填写${field.title}`;
  }
  if (isEmpty) return null;

  if (meta?.hasLength && typeof value === "string") {
    if (field.minLength != null && value.length < field.minLength) {
      return `${field.title}至少 ${field.minLength} 个字符`;
    }
    if (field.maxLength != null && value.length > field.maxLength) {
      return `${field.title}最多 ${field.maxLength} 个字符`;
    }
  }

  if (meta?.hasMinMax) {
    const n = Number(value);
    if (!Number.isNaN(n)) {
      if (field.min != null && n < field.min) return `${field.title}不能小于 ${field.min}`;
      if (field.max != null && n > field.max) return `${field.title}不能大于 ${field.max}`;
    }
  }

  if (meta?.hasPattern && field.pattern && typeof value === "string") {
    try {
      if (!new RegExp(field.pattern).test(value)) {
        return field.patternTips || `${field.title}格式不正确`;
      }
    } catch {
      // 非法正则表达式 -> 跳过
    }
  }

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

export function validateFieldState(
  field: DynamicFormField,
  state: EffectiveFieldState,
  value: unknown,
): string | null {
  return validateField({ ...field, required: state.required, pattern: state.pattern }, value);
}
