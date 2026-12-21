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

// ---- 严格日期/时间/数值解析（与后端 java.time ResolverStyle.STRICT / BigDecimal 对齐）----

function isValidCalendarDate(y: number, m: number, d: number): boolean {
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

function isValidTimeParts(hh: number, mm: number, ss: number): boolean {
  return hh >= 0 && hh <= 23 && mm >= 0 && mm <= 59 && ss >= 0 && ss <= 59;
}

// 严格日期：yyyy-MM-dd（拦截 2026-02-30 等非法日历日期）。
function parseStrictDate(v: unknown): number | null {
  if (typeof v !== "string") return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  if (!isValidCalendarDate(y, m, d)) return null;
  return Date.UTC(y, m - 1, d);
}

// 严格时间：HH:mm 或 HH:mm:ss（24 小时制）。
function parseStrictTime(v: unknown): number | null {
  if (typeof v !== "string") return null;
  const match = /^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(v);
  if (!match) return null;
  const hh = Number(match[1]);
  const mm = Number(match[2]);
  const ss = match[3] != null ? Number(match[3]) : 0;
  if (!isValidTimeParts(hh, mm, ss)) return null;
  return hh * 3600 + mm * 60 + ss;
}

// 严格日期时间：兼容空格或 T 分隔、带或不带秒（不接受毫秒与时区后缀）。
function parseStrictDateTime(v: unknown): number | null {
  if (typeof v !== "string") return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/.exec(v);
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  const hh = Number(match[4]);
  const mm = Number(match[5]);
  const ss = match[6] != null ? Number(match[6]) : 0;
  if (!isValidCalendarDate(y, m, d) || !isValidTimeParts(hh, mm, ss)) return null;
  return Date.UTC(y, m - 1, d, hh, mm, ss);
}

// 严格有限数值解析（拦截 NaN / Infinity / -Infinity 与非数字串）。
function parseFiniteNumber(v: unknown): number | null {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v === "string") {
    const s = v.trim();
    if (s === "") return null;
    const n = Number(s);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function validateUploadField(field: DynamicFormField, value: unknown): string | null {
  const empty =
    value == null ||
    value === "" ||
    (Array.isArray(value) && value.length === 0);
  if (empty) {
    return field.required === "1" ? `请上传${field.title}` : null;
  }

  let items: unknown[];
  if (Array.isArray(value)) {
    items = value;
  } else if (typeof value === "string" || (typeof value === "object" && value !== null)) {
    items = [value];
  } else {
    return `${field.title}格式不正确`;
  }

  for (const item of items) {
    if (typeof item === "string") {
      if (item.trim() === "") return `${field.title}包含无效文件项`;
    } else if (item && typeof item === "object" && !Array.isArray(item)) {
      const id = (item as Record<string, unknown>).id;
      if (typeof id !== "string" || id.trim() === "") {
        return `${field.title}包含无效文件项`;
      }
    } else {
      return `${field.title}包含无效文件项`;
    }
  }

  const minBounds = [field.minLength, field.min].filter(
    (n): n is number => typeof n === "number" && n > 0,
  );
  if (minBounds.length > 0) {
    const minRequired = Math.max(...minBounds);
    if (items.length < minRequired) {
      return `${field.title}至少上传 ${minRequired} 个文件`;
    }
  }

  const maxBounds = [field.max, field.maxLength].filter(
    (n): n is number => typeof n === "number" && n >= 1,
  );
  if (maxBounds.length > 0) {
    const maxAllowed = Math.min(...maxBounds);
    if (items.length > maxAllowed) {
      return `${field.title}最多上传 ${maxAllowed} 个文件`;
    }
  }

  return null;
}

function validateDateRangeField(field: DynamicFormField, value: unknown): string | null {
  const withTime = field.props?.withTime === true;
  if (value == null || value === "") {
    return field.required === "1" ? `请完整填写${field.title}` : null;
  }
  if (!Array.isArray(value)) {
    return `${field.title}格式不正确`;
  }
  if (value.length === 0) {
    return field.required === "1" ? `请完整填写${field.title}` : null;
  }
  if (value.some((item) => item != null && typeof item !== "string")) {
    return `${field.title}格式不正确`;
  }
  const s = typeof value[0] === "string" ? value[0] : "";
  const e = typeof value[1] === "string" ? value[1] : "";
  if (s === "" && e === "") {
    return field.required === "1" ? `请完整填写${field.title}` : null;
  }
  if (value.length !== 2 || s === "" || e === "") {
    return `请完整填写${field.title}（起止${withTime ? "时间" : "日期"}）`;
  }
  const startTs = withTime ? parseStrictDateTime(s) : parseStrictDate(s);
  const endTs = withTime ? parseStrictDateTime(e) : parseStrictDate(e);
  if (startTs == null || endTs == null) {
    return `${field.title}格式不正确，应为 ${withTime ? "yyyy-MM-dd HH:mm" : "yyyy-MM-dd"}`;
  }
  if (endTs < startTs) {
    return `${field.title}结束${withTime ? "时间" : "日期"}不能早于开始${withTime ? "时间" : "日期"}`;
  }
  return null;
}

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
    const allowDiscount = p.allowDiscount === true;
    const data = normalizePurchaseValue(value, currency, allowDiscount);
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
      if (allowDiscount && (row.discountRate <= 0 || row.discountRate > 1)) {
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

// 预览/填报用前端校验：必填 / 格式 / 长度 / 数值有限性与范围 / 正则 / 上传 / 自定义组件约束。返回错误信息（null=通过）。
function validateField(field: DynamicFormField, value: unknown): string | null {
  if (field.type === "CUSTOM") {
    return validateCustomField(field, value);
  }
  if (field.type === "UPLOAD") {
    return validateUploadField(field, value);
  }
  if (field.type === "DATERANGE") {
    return validateDateRangeField(field, value);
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

  // 日期 / 日期时间 / 时间严格格式校验。
  if (field.type === "DATE" && parseStrictDate(value) == null) {
    return `${field.title}格式不正确，应为 yyyy-MM-dd`;
  }
  if (field.type === "DATETIME" && parseStrictDateTime(value) == null) {
    return `${field.title}格式不正确，应为 yyyy-MM-dd HH:mm`;
  }
  if (field.type === "TIME" && parseStrictTime(value) == null) {
    return `${field.title}格式不正确，应为 HH:mm`;
  }

  if (meta?.hasLength && typeof value === "string") {
    if (field.minLength != null && value.length < field.minLength) {
      return `${field.title}至少 ${field.minLength} 个字符`;
    }
    if (field.maxLength != null && value.length > field.maxLength) {
      return `${field.title}最多 ${field.maxLength} 个字符`;
    }
  }

  // 数值有限性与范围（NUMBER/SLIDER/RATE，拒绝 NaN/Infinity）。
  if (meta?.hasMinMax) {
    const n = parseFiniteNumber(value);
    if (n == null) {
      return `${field.title}必须为有效数字`;
    }
    if (field.min != null && n < field.min) return `${field.title}不能小于 ${field.min}`;
    if (field.max != null && n > field.max) return `${field.title}不能大于 ${field.max}`;
    if (field.type === "RATE" && n < 0) return `${field.title}不能小于 0`;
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

  return null;
}

export function validateFieldState(
  field: DynamicFormField,
  state: EffectiveFieldState,
  value: unknown,
): string | null {
  return validateField({ ...field, required: state.required, pattern: state.pattern }, value);
}
