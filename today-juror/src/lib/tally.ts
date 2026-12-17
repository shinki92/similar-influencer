import { AGE_GROUPS, GENDERS, type Counts, type Tally, type TallyRow } from "./types";

export const SMALL_SAMPLE = 10;

const zeros = (k: number): Counts => Array.from({ length: k }, () => 0);

export function emptyTally(optionCount: number): Tally {
  return {
    n: 0,
    total: zeros(optionCount),
    byAge: { "20": zeros(optionCount), "30": zeros(optionCount), "40+": zeros(optionCount) },
    byGender: { m: zeros(optionCount), f: zeros(optionCount) },
    cell: {
      "20": { m: zeros(optionCount), f: zeros(optionCount) },
      "30": { m: zeros(optionCount), f: zeros(optionCount) },
      "40+": { m: zeros(optionCount), f: zeros(optionCount) },
    },
  };
}

/** (option, age, gender, cnt) 행을 합산 */
export function buildTally(rows: TallyRow[], optionCount: number): Tally {
  const t = emptyTally(optionCount);
  for (const r of rows) {
    const o = r.option_index;
    const c = Number(r.cnt) || 0;
    if (o < 0 || o >= optionCount) continue;
    if (!AGE_GROUPS.includes(r.age_group) || !GENDERS.includes(r.gender)) continue;
    t.n += c;
    t.total[o] += c;
    t.byAge[r.age_group][o] += c;
    t.byGender[r.gender][o] += c;
    t.cell[r.age_group][r.gender][o] += c;
  }
  return t;
}

export const sum = (c: Counts) => c.reduce((a, b) => a + b, 0);

/** 비율(0~100 정수). 분모 0이면 null */
export function percents(c: Counts): (number | null)[] {
  const s = sum(c);
  if (s === 0) return c.map(() => null);
  // 최대 잔여법으로 합계 100 맞추기
  const raw = c.map((v) => (v / s) * 100);
  const floor = raw.map(Math.floor);
  let left = 100 - floor.reduce((a, b) => a + b, 0);
  const order = raw.map((v, i) => [v - Math.floor(v), i] as const).sort((a, b) => b[0] - a[0]);
  for (const [, i] of order) {
    if (left <= 0) break;
    floor[i] += 1;
    left -= 1;
  }
  return floor;
}

export function topOption(c: Counts): number {
  let best = 0;
  c.forEach((v, i) => {
    if (v > c[best]) best = i;
  });
  return best;
}
