import type { QuizQuestion, Trend } from './types';

/** 점수(5점 만점) → 트렌드 나이 */
const TREND_AGE: Record<number, number> = { 5: 19, 4: 21, 3: 26, 2: 33, 1: 41, 0: 55 };

const COMMENTS: Record<number, string> = {
  5: '완벽해요. 이번 주 밈은 이미 다 꿰고 있네요.',
  4: '거의 다 왔어요. 단톡방에서 설명해 주는 쪽이에요.',
  3: '딱 평균이에요. 절반은 알고 절반은 눈치로 웃었죠.',
  2: '조금 늦었지만 괜찮아요. 해설만 보면 금방 따라잡아요.',
  1: '요즘 말이 낯설죠. 이번 주 카드 5장만 훑어봐요.',
  0: '오히려 좋아요. 오늘부터 배우면 다 새로워요.',
};

/** 한 번에 푸는 문항 수. 시트에 이보다 많이 넣어 두면 도전할 때마다 섞여 나와요. */
export const QUIZ_SET_SIZE = 5;

function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * 이번 주 문제 풀(pool)에서 한 세트를 뽑아요.
 * - 아직 안 푼 문제(seen에 없는 번호)를 먼저 뽑고, 모자라면 푼 문제로 채워요.
 * - 문제 순서와 보기 순서를 섞고, 정답 번호는 섞인 위치에 맞춰 다시 계산해요.
 * - seen은 이 함수가 갱신해요(전부 다 풀었으면 비우고 새로 시작).
 */
const questionKey = (q: QuizQuestion) => `${q.week}#${q.no}`;

/** 문제 풀에 넣는 최근 주차 수와, 문제가 풀에 남아 있는 기간 */
const POOL_WEEKS = 3;
const QUESTION_TTL_DAYS = 14;

/**
 * 테스트에 쓸 문제 풀. 최근 주차들의 문제를 모으고, 등록한 지 2주가 지난 문제는 빼요.
 * (시트에서 `노출여부`를 N으로 바꾼 문제는 읽을 때 이미 빠져 있어요.)
 * 그렇게 걸렀더니 한 세트(5문항)가 안 되면, 거르기 전 목록을 그대로 써요.
 */
export function buildQuizPool(quizByWeek: Record<string, QuizQuestion[]>, weeksDesc: string[], now = Date.now()): QuizQuestion[] {
  const recent = weeksDesc.slice(0, POOL_WEEKS).flatMap((week) => quizByWeek[week] ?? []);
  const cutoff = now - QUESTION_TTL_DAYS * 24 * 60 * 60 * 1000;
  const live = recent.filter((q) => {
    if (!q.registeredAt) return true;
    const time = Date.parse(`${q.registeredAt}T00:00:00+09:00`);
    return Number.isNaN(time) || time >= cutoff;
  });
  return live.length >= QUIZ_SET_SIZE ? live : recent;
}

export function pickQuizSet(pool: QuizQuestion[], seen: Set<string>, random: () => number = Math.random): QuizQuestion[] {
  const size = Math.min(QUIZ_SET_SIZE, pool.length);
  let fresh = pool.filter((q) => !seen.has(questionKey(q)));
  if (fresh.length === 0) {
    seen.clear();
    fresh = pool;
  }
  const picked = shuffled(fresh, random).slice(0, size);
  if (picked.length < size) {
    const rest = shuffled(pool.filter((q) => !picked.includes(q)), random);
    picked.push(...rest.slice(0, size - picked.length));
    seen.clear(); // 한 바퀴 다 돌았어요
  }
  picked.forEach((q) => seen.add(questionKey(q)));

  return shuffled(picked, random).map((q) => {
    const order = shuffled([0, 1, 2, 3], random);
    return {
      ...q,
      options: order.map((i) => q.options[i]) as QuizQuestion['options'],
      answer: order.indexOf(q.answer - 1) + 1,
    };
  });
}

export interface QuizResult {
  score: number;
  total: number;
  /** 5점 만점으로 환산한 점수(문항 수가 5가 아닐 때 대비) */
  scoreOutOf5: number;
  trendAge: number;
  comment: string;
}

export function gradeQuiz(questions: QuizQuestion[], answers: (number | null)[]): QuizResult {
  const total = questions.length;
  const score = questions.reduce((sum, q, i) => sum + (answers[i] === q.answer ? 1 : 0), 0);
  const scoreOutOf5 = total === 5 ? score : total > 0 ? Math.round((score / total) * 5) : 0;
  return { score, total, scoreOutOf5, trendAge: TREND_AGE[scoreOutOf5], comment: COMMENTS[scoreOutOf5] };
}

/** 결과 카드에 넣을 이번 주 키워드 1~2개 (가능하면 구분이 다른 것으로) */
export function pickWeekKeywords(trends: Trend[]): string[] {
  if (trends.length === 0) return [];
  const first = trends[0];
  const second = trends.find((t) => t.kind !== first.kind) ?? trends[1];
  return second ? [first.keyword, second.keyword] : [first.keyword];
}

export function buildShareText(result: QuizResult, keywords: string[]): string {
  const lines = [
    '젊으니테스트 · 이번 주 유행어 5문항',
    `내 점수 ${result.score}/${result.total} · 트렌드 나이 ${result.trendAge}세 🔥`,
  ];
  if (keywords.length > 0) lines.push(`이번 주 키워드: ${keywords.join(', ')}`);
  lines.push("너도 풀어봐 → 토스에서 '젊으니테스트'");
  return lines.join('\n');
}

/**
 * 문제와 관련된 같은 주차 트렌드 카드를 찾아요.
 * 시트에 연결 키가 없어서, 키워드(또는 키워드 단어)가 질문·해설에 얼마나 등장하는지로 골라요.
 */
export function findRelatedTrend(question: QuizQuestion, trends: Trend[]): Trend | null {
  const text = `${question.question} ${question.explanation}`;
  let best: Trend | null = null;
  let bestScore = 0;
  for (const trend of trends) {
    let score = 0;
    if (question.question.includes(trend.keyword)) score += 20;
    else if (text.includes(trend.keyword)) score += 10;
    for (const token of trend.keyword.split(/\s+/)) {
      if (token.length >= 2 && text.includes(token)) score += question.question.includes(token) ? 2 : 1;
    }
    if (score > bestScore) {
      best = trend;
      bestScore = score;
    }
  }
  return best;
}
