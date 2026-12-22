// 저장소 인터페이스. 화면은 이 인터페이스만 호출한다.
// - remoteStore: Supabase(실서비스, 실제 투표만 집계)
// - demoStore: .env 미설정 시 내장 7일치 + 가상 집계(화면에 '데모 데이터' 배지)
import { SEED_TOPICS } from "../data/topics";
import { addDays, kstToday } from "./date";
import { seedTallyRows } from "./demoSeed";
import { getDeviceId, getMyComment, getVotedOption, readJSON, setMyComment, setVotedOption, writeJSON } from "./local";
import { supabase } from "./supabase";
import { buildTally } from "./tally";
import type { AgeGroup, Comment, EditorOpinion, Gender, Tally, TallyRow, Topic } from "./types";

export type VoteInput = { topicId: string; optionIndex: number; ageGroup: AgeGroup; gender: Gender };
export type VoteResult = "ok" | "already" | "queued";

export interface Store {
  readonly isDemo: boolean;
  getTodayTopic(): Promise<Topic | null>;
  getTopicBySlug(slug: string): Promise<Topic | null>;
  listClosedTopics(): Promise<Topic[]>;
  getTally(topic: Topic): Promise<Tally>;
  submitVote(v: VoteInput): Promise<VoteResult>;
  getMyVote(topicId: string): Promise<number | null>;
  listComments(topicId: string): Promise<Comment[]>;
  /** 에디터 의견. 컬럼이 없거나 실패하면 빈 배열 */
  getEditorOpinions(topic: Topic): Promise<EditorOpinion[]>;
  submitComment(c: { topicId: string; body: string; optionIndex: number | null; ageGroup: AgeGroup; gender: Gender }): Promise<"ok" | "already">;
  likeComment(id: string): Promise<void>;
}

const sortComments = (list: Comment[]) =>
  list.sort((a, b) => Number(Boolean(b.mine)) - Number(Boolean(a.mine)) || b.likes - a.likes || b.createdAt.localeCompare(a.createdAt));

/* ───────────────────────── 데모 ───────────────────────── */

type DemoVote = { topicId: string; optionIndex: number; ageGroup: AgeGroup; gender: Gender };
type DemoComment = Comment;

function demoTopics(): Topic[] {
  const today = kstToday();
  return SEED_TOPICS.map((t) => ({
    id: t.slug,
    slug: t.slug,
    courtDate: addDays(today, -t.dayOffset),
    category: t.category,
    question: t.question,
    context: t.context,
    options: t.options,
    status: t.dayOffset === 0 ? "open" : "closed",
    verdictNote: t.verdictNote ?? null,
  }));
}

const DEMO_EDITOR: Record<string, EditorOpinion[]> = {
  "hoesik-2cha": [
    { option: 0, body: "2차는 업무가 아니라 관계의 연장이다. 한 번 가면 다음 주 회의가 부드러워진다." },
    { option: 1, body: "금요일 밤 10시 이후는 내 시간이다. 안 간다고 평가가 바뀌는 회사라면 그게 문제다." },
  ],
};

const parseEditor = (v: unknown): EditorOpinion[] =>
  Array.isArray(v)
    ? v
        .filter((x): x is { option?: unknown; body: string } => !!x && typeof (x as { body?: unknown }).body === "string")
        .map((x) => ({ option: typeof x.option === "number" ? x.option : null, body: x.body }))
        .slice(0, 4)
    : [];

export const demoStore: Store = {
  async getEditorOpinions(topic) {
    return DEMO_EDITOR[topic.slug] ?? [];
  },
  isDemo: true,
  async getTodayTopic() {
    return demoTopics().find((t) => t.status === "open") ?? null;
  },
  async getTopicBySlug(slug) {
    return demoTopics().find((t) => t.slug === slug) ?? null;
  },
  async listClosedTopics() {
    return demoTopics().filter((t) => t.status === "closed").sort((a, b) => b.courtDate.localeCompare(a.courtDate));
  },
  async getTally(topic) {
    const seed = SEED_TOPICS.find((s) => s.slug === topic.slug);
    const rows: TallyRow[] = seed ? seedTallyRows(seed) : [];
    for (const v of readJSON<DemoVote[]>("demo.votes", [])) {
      if (v.topicId === topic.id) rows.push({ option_index: v.optionIndex, age_group: v.ageGroup, gender: v.gender, cnt: 1 });
    }
    return buildTally(rows, topic.options.length);
  },
  async submitVote(v) {
    if (getVotedOption(v.topicId) != null) return "already";
    writeJSON("demo.votes", [...readJSON<DemoVote[]>("demo.votes", []), v]);
    setVotedOption(v.topicId, v.optionIndex);
    return "ok";
  },
  async getMyVote(topicId) {
    return getVotedOption(topicId);
  },
  async listComments(topicId) {
    const seed = SEED_TOPICS.find((s) => s.slug === topicId);
    const likes = readJSON<Record<string, number>>("demo.likes", {});
    const today = kstToday();
    const base: Comment[] = (seed?.comments ?? []).map((c, i) => ({
      id: `${topicId}-c${i}`,
      topicId,
      optionIndex: null,
      body: c.body,
      ageGroup: c.ageGroup,
      gender: c.gender,
      likes: c.likes,
      createdAt: `${addDays(today, -(seed?.dayOffset ?? 0))}T09:0${i}:00+09:00`,
    }));
    const mine = readJSON<DemoComment[]>("demo.comments", []).filter((c) => c.topicId === topicId);
    const all = [...base, ...mine].map((c) => ({ ...c, likes: c.likes + (likes[c.id] ?? 0), mine: mine.some((m) => m.id === c.id) }));
    return sortComments(all);
  },
  async submitComment(c) {
    const list = readJSON<DemoComment[]>("demo.comments", []);
    if (list.some((x) => x.topicId === c.topicId)) return "already";
    const comment: DemoComment = {
      id: `local-${Date.now()}`,
      topicId: c.topicId,
      optionIndex: c.optionIndex,
      body: c.body,
      ageGroup: c.ageGroup,
      gender: c.gender,
      likes: 0,
      createdAt: new Date().toISOString(),
    };
    writeJSON("demo.comments", [...list, comment]);
    setMyComment(c.topicId, c.body);
    return "ok";
  },
  async likeComment(id) {
    const likes = readJSON<Record<string, number>>("demo.likes", {});
    likes[id] = (likes[id] ?? 0) + 1;
    writeJSON("demo.likes", likes);
  },
};

/* ───────────────────────── Supabase ───────────────────────── */

type TopicRow = {
  id: number;
  slug: string;
  court_date: string;
  category: string;
  question: string;
  context: string | null;
  options: string[] | string;
  status: "open" | "closed";
  verdict_note: string | null;
};

const toTopic = (r: TopicRow): Topic => ({
  id: String(r.id),
  slug: r.slug,
  courtDate: r.court_date,
  category: r.category,
  question: r.question,
  context: r.context,
  options: Array.isArray(r.options) ? r.options : (JSON.parse(r.options) as string[]),
  status: r.status,
  verdictNote: r.verdict_note,
});

const TOPIC_COLS = "id, slug, court_date, category, question, context, options, status, verdict_note";

type PendingVote = VoteInput & { deviceId: string };

async function insertVote(v: PendingVote): Promise<VoteResult> {
  const { error } = await supabase!.from("votes").insert({
    topic_id: Number(v.topicId),
    device_id: v.deviceId,
    option_index: v.optionIndex,
    age_group: v.ageGroup,
    gender: v.gender,
  });
  if (!error) return "ok";
  if (error.code === "23505") return "already"; // unique 위반 = 이미 투표
  throw error;
}

/** 네트워크 실패로 보관해 둔 투표 재전송 */
export async function flushPendingVotes(): Promise<void> {
  if (!supabase) return;
  const pending = readJSON<PendingVote[]>("pendingVotes", []);
  if (!pending.length) return;
  const left: PendingVote[] = [];
  for (const v of pending) {
    try {
      await insertVote(v);
    } catch {
      left.push(v);
    }
  }
  writeJSON("pendingVotes", left);
}

export const remoteStore: Store = {
  async getEditorOpinions(topic) {
    try {
      const { data, error } = await supabase!.from("topics").select("editor_opinions").eq("id", Number(topic.id)).maybeSingle();
      if (error || !data) return [];
      return parseEditor((data as { editor_opinions?: unknown }).editor_opinions);
    } catch {
      return [];
    }
  },
  isDemo: false,
  async getTodayTopic() {
    const today = kstToday();
    const { data, error } = await supabase!
      .from("topics")
      .select(TOPIC_COLS)
      .lte("court_date", today)
      .eq("status", "open")
      .order("court_date", { ascending: false })
      .limit(1);
    if (error) throw error;
    const row = (data as TopicRow[] | null)?.[0];
    if (!row) return null;
    const t = toTopic(row);
    return t.courtDate === today ? t : { ...t, isRecentFallback: true };
  },
  async getTopicBySlug(slug) {
    const { data, error } = await supabase!.from("topics").select(TOPIC_COLS).eq("slug", slug).maybeSingle();
    if (error) throw error;
    return data ? toTopic(data as TopicRow) : null;
  },
  async listClosedTopics() {
    // status 수작업 마감을 잊어도 어제 재판이 보이도록 날짜 기준으로 판단
    const { data, error } = await supabase!
      .from("topics")
      .select(TOPIC_COLS)
      .lt("court_date", kstToday())
      .order("court_date", { ascending: false })
      .limit(30);
    if (error) throw error;
    return ((data as TopicRow[] | null) ?? []).map(toTopic);
  },
  async getTally(topic) {
    const rpc = await supabase!.rpc("topic_tally", { p_topic_id: Number(topic.id) });
    if (!rpc.error && rpc.data) return buildTally(rpc.data as TallyRow[], topic.options.length);
    // 폴백: 원본 투표를 받아 클라이언트 집계
    const { data, error } = await supabase!.from("votes").select("option_index, age_group, gender").eq("topic_id", Number(topic.id));
    if (error) throw error;
    const rows = ((data as Omit<TallyRow, "cnt">[] | null) ?? []).map((r) => ({ ...r, cnt: 1 }));
    return buildTally(rows, topic.options.length);
  },
  async submitVote(v) {
    const p: PendingVote = { ...v, deviceId: getDeviceId() };
    try {
      const r = await insertVote(p);
      setVotedOption(v.topicId, v.optionIndex);
      return r;
    } catch (e) {
      // 네트워크 실패 → 로컬 대기열에 보관 후 다음 실행 때 재전송
      if (e instanceof TypeError || (e as { message?: string })?.message?.includes("fetch")) {
        writeJSON("pendingVotes", [...readJSON<PendingVote[]>("pendingVotes", []), p]);
        setVotedOption(v.topicId, v.optionIndex);
        return "queued";
      }
      throw e;
    }
  },
  async getMyVote(topicId) {
    const cached = getVotedOption(topicId);
    if (cached != null) return cached;
    // 기기 저장소가 지워진 경우: 서버에 투표 기록이 있는지만 확인(선택지는 알 수 없음)
    const r = await supabase!.rpc("has_voted", { p_topic_id: Number(topicId), p_device_id: getDeviceId() });
    if (!r.error && r.data === true) {
      setVotedOption(topicId, -1);
      return -1;
    }
    return null;
  },
  async listComments(topicId) {
    const cols = "id, topic_id, option_index, body, age_group, gender, likes, created_at";
    let res = await supabase!.from("comments_public").select(cols).eq("topic_id", Number(topicId)).order("likes", { ascending: false }).limit(30);
    if (res.error) res = await supabase!.from("comments").select(cols).eq("topic_id", Number(topicId)).order("likes", { ascending: false }).limit(30);
    if (res.error) throw res.error;
    const myBody = getMyComment(topicId);
    type Row = { id: number; topic_id: number; option_index: number | null; body: string; age_group: AgeGroup | null; gender: Gender | null; likes: number; created_at: string };
    return sortComments(
      ((res.data as Row[] | null) ?? []).map((r) => ({
        id: String(r.id),
        topicId: String(r.topic_id),
        optionIndex: r.option_index,
        body: r.body,
        ageGroup: r.age_group,
        gender: r.gender,
        likes: r.likes,
        createdAt: r.created_at,
        mine: myBody != null && r.body === myBody,
      })),
    );
  },
  async submitComment(c) {
    const { error } = await supabase!.from("comments").insert({
      topic_id: Number(c.topicId),
      device_id: getDeviceId(),
      option_index: c.optionIndex,
      body: c.body,
      age_group: c.ageGroup,
      gender: c.gender,
    });
    if (error && error.code !== "23505") throw error;
    if (!error) setMyComment(c.topicId, c.body);
    return error ? "already" : "ok";
  },
  async likeComment(id) {
    const { error } = await supabase!.rpc("bump_like", { p_comment_id: Number(id) });
    if (error) throw error;
  },
};

export const store: Store = supabase ? remoteStore : demoStore;
