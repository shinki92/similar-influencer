// 데모 모드 전용 내장 콘텐츠. 실서비스(Supabase 연결)에서는 쓰지 않는다.
import type { AgeGroup, Gender } from "../lib/types";

export type SeedTopic = {
  slug: string;
  dayOffset: number; // 0 = 오늘 (KST), 6 = 6일 전
  category: string;
  question: string;
  context: string;
  options: string[];
  status: "open" | "closed";
  verdictNote?: string;
  seed: {
    total: number;
    shares: number[];
    skews?: { cell: string; option: number; delta: number }[];
  };
  comments: { body: string; ageGroup: AgeGroup; gender: Gender; likes: number }[];
};

export const SEED_TOPICS: SeedTopic[] = [
  {
    slug: "hoesik-2cha", dayOffset: 0, category: "직장",
    question: "회식 끝나고 상사가 '2차 가자'고 한다. 너라면?",
    context: "금요일 밤 10시, 1차는 끝났고 내일은 토요일. 눈치와 내 시간 사이.",
    options: ["웃으면서 2차 따라간다", "핑계 대고 집에 간다", "한 잔만 하고 먼저 빠진다"],
    status: "open",
    seed: { total: 212, shares: [0.42, 0.31, 0.27], skews: [
      { cell: "30|m", option: 0, delta: 14 },
      { cell: "20|f", option: 1, delta: 18 },
    ] },
    comments: [
      { body: "어차피 안 가면 다음 주에 두 배로 불린다", ageGroup: "30", gender: "m", likes: 41 },
      { body: "토요일 출근 없으면 모르겠는데, 내 시간이 먼저다", ageGroup: "20", gender: "f", likes: 33 },
    ],
  },
  {
    slug: "chuck-bang", dayOffset: 1, category: "축의금",
    question: "청첩장을 못 받은 지인 결혼식 소식. 축의금은?",
    context: "단톡방에서 소식만 들었다. 초대는 없었다.",
    options: ["안 낸다 (축하만)", "5만원", "10만원"],
    status: "closed",
    verdictNote: "절반에 가깝게 '축하만' — 초대받지 않았다면 축의금도 없다",
    seed: { total: 638, shares: [0.46, 0.38, 0.16], skews: [
      { cell: "40+|f", option: 2, delta: 9 },
    ] },
    comments: [
      { body: "초대도 안 했는데 돈만 보내면 그게 더 이상하다", ageGroup: "20", gender: "m", likes: 88 },
      { body: "연이 있으면 5만원은 한다, 그게 인지상정", ageGroup: "40+", gender: "f", likes: 52 },
    ],
  },
  {
    slug: "cafe-2hours", dayOffset: 2, category: "카페",
    question: "카페에서 2시간 노트북 작업. 적정 주문량은?",
    context: "자리는 넉넉하지 않고, 옆 테이블은 두 번 갈아탄 사람.",
    options: ["음료 1잔이면 충분", "1시간마다 한 잔씩 추가", "디저트까지 시켜야 마음 편함"],
    status: "closed",
    verdictNote: "'한 잔이면 충분'이 과반 — 다만 40대는 '한 잔 더'가 눈에 띄게 높다",
    seed: { total: 742, shares: [0.52, 0.34, 0.14], skews: [
      { cell: "40+|m", option: 1, delta: 12 },
      { cell: "20|f", option: 0, delta: 7 },
    ] },
    comments: [
      { body: "자리 오래 쓰는 만큼 한 잔 더 시키는 게 서로 편하다", ageGroup: "30", gender: "f", likes: 64 },
      { body: "1잔 값에 자리값이 포함돼 있다고 생각한다", ageGroup: "20", gender: "m", likes: 57 },
    ],
  },
  {
    slug: "date-cost", dayOffset: 3, category: "연애",
    question: "데이트 비용, 더 버는 사람이 더 내야 할까?",
    context: "월급 차이가 두 배. 매번 반반이 편한 건지는 또 다른 문제.",
    options: ["더 버는 쪽이 더 낸다", "무조건 반반", "상황 봐서 유동적으로"],
    status: "closed",
    verdictNote: "'상황 봐서'가 압도적 — 금액보다 서로의 기분이 기준",
    seed: { total: 921, shares: [0.24, 0.21, 0.55], skews: [
      { cell: "20|m", option: 1, delta: 12 },
      { cell: "30|f", option: 0, delta: 11 },
    ] },
    comments: [
      { body: "금액 맞추려다 계산대에서 싸우는 게 더 이상하다", ageGroup: "30", gender: "m", likes: 121 },
      { body: "반반이 서로 편한 건 사실이다, 빚지는 느낌 없이", ageGroup: "20", gender: "f", likes: 96 },
    ],
  },
  {
    slug: "payday-first", dayOffset: 4, category: "소비",
    question: "월급날, 가장 먼저 하는 건?",
    context: "통장에 찍히는 순간부터 다음 달이 시작된다.",
    options: ["저축·투자부터 자동이체", "카드값·고정비 정리", "갖고 싶던 것부터 지른다"],
    status: "closed",
    verdictNote: "'고정비 정리'가 1위, 20대는 '지르기' 비중이 확실히 높다",
    seed: { total: 884, shares: [0.33, 0.49, 0.18], skews: [
      { cell: "40+|m", option: 0, delta: 15 },
      { cell: "20|f", option: 2, delta: 13 },
    ] },
    comments: [
      { body: "순서가 바뀌면 그 달은 항상 마이너스로 끝난다", ageGroup: "40+", gender: "m", likes: 73 },
      { body: "한 달 버틴 나에게 주는 선물, 이건 못 참지", ageGroup: "20", gender: "f", likes: 69 },
    ],
  },
  {
    slug: "holiday-allowance", dayOffset: 5, category: "명절",
    question: "명절 부모님 용돈, 형제끼리 금액을 맞춰야 할까?",
    context: "형은 20만원, 나는 10만원. 부모님은 아무 말 안 하신다.",
    options: ["맞춘다 (서로 눈치 없게)", "각자 형편대로", "한 명이 모아서 대표로 드린다"],
    status: "closed",
    verdictNote: "'각자 형편대로'가 근소하게 우세 — 맞추자는 말이 부담이 된다는 의견",
    seed: { total: 512, shares: [0.41, 0.47, 0.12], skews: [
      { cell: "30|m", option: 0, delta: 10 },
    ] },
    comments: [
      { body: "금액이 다르면 결국 부모님이 눈치를 주신다", ageGroup: "30", gender: "f", likes: 45 },
      { body: "형편대로가 맞다, 맞추자고 하면 그게 부담이 된다", ageGroup: "40+", gender: "m", likes: 61 },
    ],
  },
  {
    slug: "floor-noise", dayOffset: 6, category: "이웃",
    question: "윗집 층간소음, 몇 시부터 항의해도 될까?",
    context: "매일 밤 발소리. 참다가 한 번은 말해야 한다면.",
    options: ["밤 10시부터", "밤 11시부터", "12시 넘어야 한다"],
    status: "closed",
    verdictNote: "'밤 10시부터'가 1위 — 다들 아침에 일어난다는 현실적 기준",
    seed: { total: 766, shares: [0.58, 0.31, 0.11], skews: [
      { cell: "20|f", option: 0, delta: 9 },
      { cell: "40+|m", option: 1, delta: 8 },
    ] },
    comments: [
      { body: "10시면 충분히 늦다, 다들 아침에 일어난다", ageGroup: "20", gender: "m", likes: 84 },
      { body: "11시 전엔 우리 집도 아이가 뛴다, 서로 그 정도는", ageGroup: "40+", gender: "f", likes: 58 },
    ],
  },
];
