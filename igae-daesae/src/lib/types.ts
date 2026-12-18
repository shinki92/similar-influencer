export interface Trend {
  week: string;
  keyword: string;
  /** 유행어 / 챌린지 / 밈 (그 외 값도 텍스트 그대로 보여줘요) */
  kind: string;
  meaning: string;
  /** 카톡 예문. 비어 있으면 복사 버튼을 숨겨요. */
  example: string;
  /** 원본 링크(http/https). 없으면 빈 문자열. */
  link: string;
}

export interface QuizQuestion {
  week: string;
  no: number;
  question: string;
  options: [string, string, string, string];
  /** 1~4 */
  answer: number;
  explanation: string;
  /** 시트 `등록일`(YYYY-MM-DD). 없을 수 있어요. */
  registeredAt?: string;
}

/** sheet: 시트에서 읽음 · partial: 일부만 시트 · fallback: 내장 데이터 */
export type ContentSource = 'sheet' | 'partial' | 'fallback';

export interface Content {
  /** 최신 주차가 맨 앞 */
  weeks: string[];
  currentWeek: string;
  trendsByWeek: Record<string, Trend[]>;
  /** 테스트에 쓰는 주차(보통 currentWeek) */
  quizWeek: string;
  quizByWeek: Record<string, QuizQuestion[]>;
  source: ContentSource;
  fetchedAt: number;
}
