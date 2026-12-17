// 데모 집계 생성기 — 결정적(새로고침해도 같은 숫자). Math.random 금지.
import type { SeedTopic } from "../data/topics";
import { AGE_GROUPS, GENDERS, type AgeGroup, type Gender, type TallyRow } from "./types";

function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** -1 ~ 1 사이 결정적 값 */
const unit = (key: string) => (hash(key) % 2001) / 1000 - 1;

/** total을 k개로 최대한 고르게 나눈 정수 배열(합계 보존) */
function splitEven(total: number, k: number, salt: string): number[] {
  const base = Math.floor(total / k);
  const out = Array.from({ length: k }, () => base);
  let rest = total - base * k;
  const order = out.map((_, i) => i).sort((a, b) => hash(salt + a) - hash(salt + b));
  for (const i of order) {
    if (rest <= 0) break;
    out[i] += 1;
    rest -= 1;
  }
  return out;
}

/** 비율 배열을 합계 n인 정수 배열로(최대 잔여법) */
function apportion(shares: number[], n: number): number[] {
  const s = shares.reduce((a, b) => a + b, 0) || 1;
  const raw = shares.map((v) => (v / s) * n);
  const out = raw.map(Math.floor);
  let left = n - out.reduce((a, b) => a + b, 0);
  const order = raw.map((v, i) => [v - Math.floor(v), i] as const).sort((a, b) => b[0] - a[0]);
  for (const [, i] of order) {
    if (left <= 0) break;
    out[i] += 1;
    left -= 1;
  }
  return out;
}

export function seedTallyRows(t: SeedTopic): TallyRow[] {
  const k = t.options.length;
  const cells: [AgeGroup, Gender][] = [];
  for (const a of AGE_GROUPS) for (const g of GENDERS) cells.push([a, g]);

  // 1) 셀별 인원(합계 = total)
  const cellTotals = splitEven(t.seed.total, cells.length, t.slug);

  const rows: TallyRow[] = [];
  cells.forEach(([a, g], ci) => {
    const key = `${a}|${g}`;
    // 2) 기본 비율 + 3) skew: 해당 선택지 +delta%p, 같은 셀 다른 선택지에서 비례 차감
    const shares = t.seed.shares.slice(0, k).map((v) => v * 100);
    for (const sk of t.seed.skews ?? []) {
      if (sk.cell !== key || sk.option >= k) continue;
      const othersSum = shares.reduce((acc, v, i) => (i === sk.option ? acc : acc + v), 0) || 1;
      shares.forEach((v, i) => {
        shares[i] = i === sk.option ? v + sk.delta : Math.max(0, v - (sk.delta * v) / othersSum);
      });
    }
    // 4) ±3%p 결정적 지터
    const jittered = shares.map((v, i) => Math.max(0.5, v + 3 * unit(`${t.slug}${key}${i}`)));
    // 5) 셀 합계 보정
    const counts = apportion(jittered, cellTotals[ci]);
    counts.forEach((cnt, i) => rows.push({ option_index: i, age_group: a, gender: g, cnt }));
  });
  return rows;
}
