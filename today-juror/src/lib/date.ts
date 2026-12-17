// 모든 날짜는 KST(Asia/Seoul, UTC+9, 서머타임 없음) 기준.
import { getServerTime } from "@apps-in-toss/web-framework";

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
let serverOffsetMs = 0;

/** 토스 서버 시간으로 기기 시계 오차 보정(실패하면 기기 시간 사용) */
export async function syncServerTime(): Promise<void> {
  try {
    const t = await getServerTime();
    if (typeof t === "number" && t > 0) serverOffsetMs = t - Date.now();
  } catch {
    /* 토스 앱 밖(브라우저)에서는 지원되지 않음 */
  }
}

export const nowMs = () => Date.now() + serverOffsetMs;

/** KST 기준 YYYY-MM-DD */
export function kstDateString(ms: number = nowMs()): string {
  const d = new Date(ms + KST_OFFSET_MS);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function kstToday(): string {
  return kstDateString();
}

/** YYYY-MM-DD 에서 n일 뺀 날짜 */
export function addDays(date: string, delta: number): string {
  const [y, m, d] = date.split("-").map(Number);
  const t = Date.UTC(y, m - 1, d) + delta * 86400000;
  const r = new Date(t);
  return `${r.getUTCFullYear()}-${String(r.getUTCMonth() + 1).padStart(2, "0")}-${String(r.getUTCDate()).padStart(2, "0")}`;
}

const WEEKDAY = ["일", "월", "화", "수", "목", "금", "토"];

/** "12월 16일 화요일" */
export function formatKoreanDate(date: string, withWeekday = true): string {
  const [y, m, d] = date.split("-").map(Number);
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return withWeekday ? `${m}월 ${d}일 ${WEEKDAY[wd]}요일` : `${m}월 ${d}일`;
}
