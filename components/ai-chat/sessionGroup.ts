import type { ChatSession } from "@/types";

const DAY_MS = 24 * 60 * 60 * 1000;

export interface SessionGroup {
  label: string;
  items: ChatSession[];
}

// 按更新时间将历史会话分组为 今天 / 近7天 / 近30天 / 更早。
export function groupSessionsByTime(
  sessions: ChatSession[],
  todayStart: number,
): SessionGroup[] {
  const buckets: Record<string, ChatSession[]> = {
    今天: [],
    近7天: [],
    近30天: [],
    更早: [],
  };
  const weekStart = todayStart - 6 * DAY_MS;
  const monthStart = todayStart - 29 * DAY_MS;

  for (const s of sessions) {
    const raw = s.updateTime || s.createTime || "";
    const ts = raw ? Date.parse(raw.replace(" ", "T")) : Number.NaN;
    if (Number.isNaN(ts)) {
      buckets["更早"].push(s);
    } else if (ts >= todayStart) {
      buckets["今天"].push(s);
    } else if (ts >= weekStart) {
      buckets["近7天"].push(s);
    } else if (ts >= monthStart) {
      buckets["近30天"].push(s);
    } else {
      buckets["更早"].push(s);
    }
  }

  return (["今天", "近7天", "近30天", "更早"] as const)
    .map((label) => ({ label, items: buckets[label] }))
    .filter((g) => g.items.length > 0);
}
