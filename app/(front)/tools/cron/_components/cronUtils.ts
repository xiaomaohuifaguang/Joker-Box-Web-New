import cronstrue from "cronstrue/dist/cronstrue-i18n";
import { parseExpression } from "cron-parser";

export interface CronFieldMeta {
  key: "minute" | "hour" | "day" | "month" | "weekday";
  label: string;
  range: string;
  min: number;
  max: number;
  quickOptions: { label: string; value: string }[];
}

export const DEFAULT_CRON_FIELDS = ["0", "0", "*", "*", "*"] as const;

export const CRON_FIELDS: readonly CronFieldMeta[] = [
  {
    key: "minute",
    label: "分",
    range: "0-59",
    min: 0,
    max: 59,
    quickOptions: [
      { label: "每分钟", value: "*" },
      { label: "整点 (0)", value: "0" },
      { label: "每 5 分", value: "*/5" },
      { label: "每 10 分", value: "*/10" },
      { label: "每 15 分", value: "*/15" },
      { label: "每 30 分", value: "*/30" },
      { label: "0 与 30 分", value: "0,30" },
    ],
  },
  {
    key: "hour",
    label: "时",
    range: "0-23",
    min: 0,
    max: 23,
    quickOptions: [
      { label: "每小时", value: "*" },
      { label: "0 点", value: "0" },
      { label: "8 点", value: "8" },
      { label: "9 点", value: "9" },
      { label: "12 点", value: "12" },
      { label: "18 点", value: "18" },
      { label: "工作时段 (9-18)", value: "9-18" },
      { label: "每 2 小时", value: "*/2" },
      { label: "每 6 小时", value: "*/6" },
    ],
  },
  {
    key: "day",
    label: "日",
    range: "1-31",
    min: 1,
    max: 31,
    quickOptions: [
      { label: "每天", value: "*" },
      { label: "每月 1 号", value: "1" },
      { label: "15 号", value: "15" },
      { label: "1 与 15 号", value: "1,15" },
      { label: "每 2 天", value: "*/2" },
      { label: "上半月 (1-15)", value: "1-15" },
    ],
  },
  {
    key: "month",
    label: "月",
    range: "1-12",
    min: 1,
    max: 12,
    quickOptions: [
      { label: "每月", value: "*" },
      { label: "1 月", value: "1" },
      { label: "每季度首月", value: "1,4,7,10" },
      { label: "每 2 个月", value: "*/2" },
      { label: "上半年 (1-6)", value: "1-6" },
      { label: "下半年 (7-12)", value: "7-12" },
    ],
  },
  {
    key: "weekday",
    label: "周",
    range: "0-6",
    min: 0,
    max: 6,
    quickOptions: [
      { label: "不限 (*)", value: "*" },
      { label: "工作日 (1-5)", value: "1-5" },
      { label: "周末 (0,6)", value: "0,6" },
      { label: "仅周一", value: "1" },
      { label: "一三五", value: "1,3,5" },
    ],
  },
];

export const WEEKDAY_OPTIONS: readonly { value: string; short: string; full: string }[] = [
  { value: "1", short: "一", full: "周一" },
  { value: "2", short: "二", full: "周二" },
  { value: "3", short: "三", full: "周三" },
  { value: "4", short: "四", full: "周四" },
  { value: "5", short: "五", full: "周五" },
  { value: "6", short: "六", full: "周六" },
  { value: "0", short: "日", full: "周日" },
];

export interface CronPresetGroup {
  title: string;
  items: { label: string; fields: string[] }[];
}

export const PRESET_GROUPS: readonly CronPresetGroup[] = [
  {
    title: "高频轮询",
    items: [
      { label: "每分钟", fields: ["*", "*", "*", "*", "*"] },
      { label: "每 5 分钟", fields: ["*/5", "*", "*", "*", "*"] },
      { label: "每 15 分钟", fields: ["*/15", "*", "*", "*", "*"] },
      { label: "每小时整点", fields: ["0", "*", "*", "*", "*"] },
    ],
  },
  {
    title: "每日定时",
    items: [
      { label: "每天 0 点", fields: ["0", "0", "*", "*", "*"] },
      { label: "每天 8 点", fields: ["0", "8", "*", "*", "*"] },
      { label: "每天早晚 9 点", fields: ["0", "9,21", "*", "*", "*"] },
      { label: "工作时段每半小时", fields: ["*/30", "9-18", "*", "*", "1-5"] },
    ],
  },
  {
    title: "周期与工作日",
    items: [
      { label: "工作日 9 点", fields: ["0", "9", "*", "*", "1-5"] },
      { label: "每周一 9 点", fields: ["0", "9", "*", "*", "1"] },
      { label: "每月 1 号 0 点", fields: ["0", "0", "1", "*", "*"] },
      { label: "每年 1 月 1 日", fields: ["0", "0", "1", "1", "*"] },
    ],
  },
];

export const SYNTAX_ITEMS: readonly {
  symbol: string;
  name: string;
  example: string;
  desc: string;
}[] = [
  { symbol: "*", name: "任意值", example: "*", desc: "匹配该段的每个时间单位" },
  { symbol: ",", name: "列举值", example: "1,15", desc: "指定多个离散值，逗号分隔" },
  { symbol: "-", name: "范围值", example: "9-18", desc: "指定连续区间（含首尾）" },
  { symbol: "/", name: "步长间隔", example: "*/5", desc: "从起始值起每隔 N 触发一次" },
];

export interface CronParseResult {
  description: string | null;
  nextRuns: Date[];
  error: string | null;
}

const WEEKDAY_NAME: Record<number, string> = {
  0: "周日",
  1: "周一",
  2: "周二",
  3: "周三",
  4: "周四",
  5: "周五",
  6: "周六",
  7: "周日",
};

/** 将 cron-parser 常见英文报错转成易读中文提示。 */
export function translateCronError(raw: string): string {
  const msg = raw.trim();
  if (/expected 5|must have|parts/i.test(msg)) {
    return "需要标准 5 段表达式（分 时 日 月 周），各段以空格分隔";
  }
  if (/constraint chars expected/i.test(msg)) {
    return "包含不支持的字符，仅支持数字及 * , - / 符号";
  }
  if (/out of range|invalid range|greater than/i.test(msg)) {
    return "某段数值超出允许范围，请核对分(0-59)、时(0-23)、日(1-31)、月(1-12)、周(0-6)";
  }
  if (/invalid explicit day of month/i.test(msg)) {
    return "所选月份不存在该日期（例如 2 月 30 日）";
  }
  if (/invalid repeat interval|step/i.test(msg)) {
    return "步长格式无效，请使用正整数（如 */5）";
  }
  return `语法解析失败：${msg}`;
}

/** 实时解析 5 段表达式，返回中文自然语言说明与接下来 count 次触发时间。 */
export function parseCronExpression(
  fields: readonly string[],
  count: number,
  currentDate?: Date,
): CronParseResult {
  const trimmed = fields.map((f) => f.trim());
  const emptyIdx = trimmed.findIndex((f) => !f);
  if (emptyIdx !== -1) {
    return {
      description: null,
      nextRuns: [],
      error: `「${CRON_FIELDS[emptyIdx].label}」不能为空，如不限制请填 *`,
    };
  }

  const cron = trimmed.join(" ");
  if (cron.split(/\s+/).length !== 5) {
    return {
      description: null,
      nextRuns: [],
      error: "每个分段内不要包含空格，标准 Cron 共 5 段（分 时 日 月 周）",
    };
  }

  try {
    const iter = parseExpression(cron, currentDate ? { currentDate } : undefined);
    const nextRuns: Date[] = [];
    for (let i = 0; i < count; i++) {
      nextRuns.push(iter.next().toDate());
    }
    const description = cronstrue.toString(cron, {
      locale: "zh_CN",
      use24HourTimeFormat: true,
    });
    return { description, nextRuns, error: null };
  } catch (e) {
    return {
      description: null,
      nextRuns: [],
      error: translateCronError(e instanceof Error ? e.message : String(e)),
    };
  }
}

/** 单段语义简述：显示在每张分段卡片底部，帮助理解当前段含义。 */
export function describeField(index: number, raw: string): string {
  const v = raw.trim();
  if (!v) return "未填写";

  const everyLabels = ["每分钟", "每小时", "每天", "每月", "每周不限"];
  const stepUnits = ["分钟", "小时", "天", "个月", "天"];

  if (v === "*") return everyLabels[index] ?? "任意";

  const stepMatch = /^\*\/(\d+)$/.exec(v);
  if (stepMatch) {
    return `每 ${stepMatch[1]} ${stepUnits[index]}`;
  }

  // 周字段特殊翻译
  if (index === 4) {
    if (v === "1-5") return "工作日";
    if (v === "0,6" || v === "6,0" || v === "6,7") return "周末";
    const singleDay = /^([0-7])$/.exec(v);
    if (singleDay) return WEEKDAY_NAME[Number(singleDay[1])] ?? v;
    const rangeDay = /^([0-7])-([0-7])$/.exec(v);
    if (rangeDay) {
      const a = WEEKDAY_NAME[Number(rangeDay[1])];
      const b = WEEKDAY_NAME[Number(rangeDay[2])];
      if (a && b) return `${a}至${b}`;
    }
    if (/^[0-7](,[0-7])+$/.test(v)) {
      const parts = v.split(",").map((d) => WEEKDAY_NAME[Number(d)] ?? d);
      return parts.length <= 3 ? parts.join("、") : `已选 ${parts.length} 天`;
    }
  }

  if (/^\d+$/.test(v)) {
    const n = Number(v);
    if (index === 0) return `第 ${String(n).padStart(2, "0")} 分`;
    if (index === 1) return `${String(n).padStart(2, "0")} 点`;
    if (index === 2) return `${n} 号`;
    if (index === 3) return `${n} 月`;
  }

  const rangeMatch = /^(\d+)-(\d+)$/.exec(v);
  if (rangeMatch) {
    const [, a, b] = rangeMatch;
    if (index === 0) return `${a}–${b} 分`;
    if (index === 1) return `${a}–${b} 点`;
    if (index === 2) return `${a}–${b} 号`;
    if (index === 3) return `${a}–${b} 月`;
  }

  if (/^\d+(,\d+)+$/.test(v)) {
    const list = v.split(",");
    return `指定 ${list.length} 项`;
  }

  return "自定义规则";
}

/** 格式化「距离下一次触发还有多久」。 */
export function formatCountdown(targetMs: number, nowMs: number): string {
  const diffSec = Math.max(0, Math.floor((targetMs - nowMs) / 1000));
  if (diffSec === 0) return "即将触发";

  const days = Math.floor(diffSec / 86400);
  const hours = Math.floor((diffSec % 86400) / 3600);
  const minutes = Math.floor((diffSec % 3600) / 60);
  const seconds = diffSec % 60;

  if (days > 0) {
    return hours > 0 ? `${days} 天 ${hours} 小时后` : `${days} 天后`;
  }
  if (hours > 0) {
    return minutes > 0 ? `${hours} 小时 ${minutes} 分后` : `${hours} 小时后`;
  }
  if (minutes > 0) {
    return `${minutes} 分 ${String(seconds).padStart(2, "0")} 秒后`;
  }
  return `${seconds} 秒后`;
}

/** 格式化相邻两次触发之间的时间间隔徽标。 */
export function formatRunGap(prev: Date, curr: Date): string {
  const diffMin = Math.round((curr.getTime() - prev.getTime()) / 60000);
  if (diffMin < 60) return `+${diffMin} 分钟`;
  const diffHour = diffMin / 60;
  if (diffHour < 24 && Number.isInteger(diffHour)) return `+${diffHour} 小时`;
  if (diffHour < 24) {
    const h = Math.floor(diffMin / 60);
    const m = diffMin % 60;
    return `+${h}h ${m}m`;
  }
  const diffDay = Math.round(diffHour / 24);
  if (diffDay < 30) return `+${diffDay} 天`;
  if (diffDay >= 360) return `+${Math.round(diffDay / 365)} 年`;
  return `+${Math.round(diffDay / 30)} 个月`;
}

/** 解析周字段中已选中的星期集合（0=周日, 1-6=周一至周六）；`*` 返回空集由 UI 标为不限。 */
export function parseSelectedWeekdays(raw: string): Set<string> {
  const v = raw.trim();
  const out = new Set<string>();
  if (!v || v === "*") return out;

  for (const part of v.split(",")) {
    const single = /^([0-7])$/.exec(part.trim());
    if (single) {
      out.add(single[1] === "7" ? "0" : single[1]);
      continue;
    }
    const range = /^([0-7])-([0-7])$/.exec(part.trim());
    if (range) {
      const start = Number(range[1]);
      const end = Number(range[2]);
      if (start <= end) {
        for (let d = start; d <= end; d++) {
          out.add(d === 7 ? "0" : String(d));
        }
      }
    }
  }
  return out;
}

/** 点击星期开关时生成干净的周字段表达式（支持自动折叠 1-5、0,6 或 *）。 */
export function toggleWeekday(raw: string, day: string): string {
  const current = parseSelectedWeekdays(raw);
  if (current.has(day)) {
    current.delete(day);
  } else {
    current.add(day);
  }

  if (current.size === 0 || current.size === 7) return "*";

  const nums = Array.from(current)
    .map(Number)
    .sort((a, b) => a - b);

  // 检测连续区间（至少 3 天折叠为 a-b，例如 1-5）
  const isContiguous =
    nums.length >= 3 && nums.every((n, i) => i === 0 || n === nums[i - 1] + 1);
  if (isContiguous) {
    return `${nums[0]}-${nums[nums.length - 1]}`;
  }

  return nums.join(",");
}

/** 尝试将粘贴的整条文本拆成 5 段表达式，失败返回 null。 */
export function splitPastedCron(text: string): string[] | null {
  const parts = text.trim().split(/\s+/);
  return parts.length === 5 ? parts : null;
}
