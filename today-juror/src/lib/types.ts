export type AgeGroup = "20" | "30" | "40+";
export type Gender = "m" | "f";

export const AGE_GROUPS: AgeGroup[] = ["20", "30", "40+"];
export const GENDERS: Gender[] = ["m", "f"];

export const AGE_LABEL: Record<AgeGroup, string> = { "20": "20대", "30": "30대", "40+": "40대+" };
export const GENDER_LABEL: Record<Gender, string> = { m: "남", f: "여" };

export type Profile = { ageGroup: AgeGroup; gender: Gender };

export type Topic = {
  id: string;
  slug: string;
  courtDate: string; // YYYY-MM-DD (KST)
  category: string;
  question: string;
  context: string | null;
  options: string[];
  status: "open" | "closed";
  verdictNote: string | null;
  /** 오늘 날짜 재판이 없어 최근 open 재판으로 대체된 경우 */
  isRecentFallback?: boolean;
};

/** 에디터 의견: 토론을 돕기 위해 운영자가 넣는 상반된 의견. 투표 수에 포함되지 않는다. */
export type EditorOpinion = { option: number | null; body: string };

/** 선택지별 인원 배열(index = option_index) */
export type Counts = number[];

export type Tally = {
  n: number;
  total: Counts;
  byAge: Record<AgeGroup, Counts>;
  byGender: Record<Gender, Counts>;
  cell: Record<AgeGroup, Record<Gender, Counts>>;
};

export type Comment = {
  id: string;
  topicId: string;
  optionIndex: number | null;
  body: string;
  ageGroup: AgeGroup | null;
  gender: Gender | null;
  likes: number;
  createdAt: string;
  mine?: boolean;
};

export type TallyRow = { option_index: number; age_group: AgeGroup; gender: Gender; cnt: number };
