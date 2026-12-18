/**
 * 콘텐츠 데이터 레이어
 *
 * 구글 시트(요즘뭐떠_토스미니앱_DB)를 gviz JSON 엔드포인트로 읽어요.
 * API 키·백엔드가 필요 없고, 시트만 고치면 앱 재검수 없이 콘텐츠가 바뀌어요.
 * (시트가 '링크가 있는 모든 사용자 - 뷰어'로 공유되어 있어야 해요)
 *
 * 읽기 실패(네트워크·비공개·파싱 오류) 시에는 src/data/fallback.json 을 그대로 보여줘요.
 */
import fallbackData from '../data/fallback.json';
import type { Content, ContentSource, QuizQuestion, Trend } from './types';

export const SPREADSHEET_ID = '1__8fNI2elwBjgFFFssXrkB5ZSqx2NGFh_gCgVI9bQz0';
const SHEET_TRENDS = 'trends';
const SHEET_QUIZ = 'quiz';

const CACHE_KEY = 'igds:content:v1';
const CACHE_TTL_MS = 5 * 60 * 1000;
const FETCH_TIMEOUT_MS = 8000;

type Row = Record<string, unknown>;

interface GvizResponse {
  status?: string;
  errors?: { message?: string; detailed_message?: string }[];
  table?: {
    cols?: { id?: string; label?: string }[];
    rows?: ({ c?: ({ v?: unknown; f?: string } | null)[] } | null)[];
  };
}

function gvizUrl(sheet: string, responseHandler?: string): string {
  const tqx = responseHandler ? `out:json;responseHandler:${responseHandler}` : 'out:json';
  return `https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/gviz/tq?tqx=${tqx}&headers=1&sheet=${encodeURIComponent(sheet)}`;
}

/* ───────────── gviz 파싱 ───────────── */

/** `/*O_o*\/ google.visualization.Query.setResponse({...});` → 객체 */
export function parseGvizText(text: string): GvizResponse {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) throw new Error('gviz 응답 형식이 아니에요');
  return JSON.parse(text.slice(start, end + 1)) as GvizResponse;
}

/** gviz 응답 → `{ 헤더라벨: 값 }` 객체 배열 */
export function gvizToRows(res: GvizResponse): Row[] {
  if (res.status === 'error') {
    throw new Error(res.errors?.[0]?.detailed_message ?? res.errors?.[0]?.message ?? 'gviz error');
  }
  const cols = res.table?.cols ?? [];
  const rawRows = (res.table?.rows ?? []).map((r) => (r?.c ?? []).map((cell) => cell?.v ?? null));

  let labels = cols.map((c) => String(c.label ?? '').trim());
  let dataRows = rawRows;
  // 열이 전부 문자열이면 gviz가 헤더를 못 잡고 1행을 데이터로 줄 때가 있어요 → 1행을 헤더로 사용
  if (labels.every((l) => l === '') && rawRows.length > 0) {
    labels = rawRows[0].map((v) => String(v ?? '').trim());
    dataRows = rawRows.slice(1);
  }

  return dataRows.map((cells) => {
    const row: Row = {};
    labels.forEach((label, i) => {
      if (label) row[label] = cells[i] ?? null;
    });
    return row;
  });
}

/* ───────────── 행 가공 ───────────── */

const str = (v: unknown): string => (v == null ? '' : String(v).trim());

function toInt(v: unknown): number | null {
  const n = typeof v === 'number' ? v : Number(str(v));
  return Number.isInteger(n) ? n : null;
}

/** '2026-12-2W' → 정렬용 숫자. 형식이 다르면 0. */
export function weekSortKey(week: string): number {
  const m = /(\d{4})\D+(\d{1,2})\D+(\d{1,2})/.exec(week);
  if (!m) return 0;
  return Number(m[1]) * 10000 + Number(m[2]) * 100 + Number(m[3]);
}

/** 최신 주차가 앞에 오도록 정렬 */
export function sortWeeksDesc(weeks: string[]): string[] {
  return [...new Set(weeks)].sort((a, b) => weekSortKey(b) - weekSortKey(a) || b.localeCompare(a));
}

/** '2026-12-2W' → '2026년 12월 2주차' */
export function formatWeekLabel(week: string): string {
  const m = /(\d{4})\D+(\d{1,2})\D+(\d{1,2})/.exec(week);
  return m ? `${m[1]}년 ${Number(m[2])}월 ${Number(m[3])}주차` : week;
}

/**
 * @param requireVisible true면 `노출여부`가 Y인 행만 남겨요(시트 데이터). 폴백 JSON은 컬럼이 없어 false.
 */
export function normalizeTrends(rows: Row[], requireVisible: boolean): Trend[] {
  const out: Trend[] = [];
  for (const row of rows) {
    try {
      if (requireVisible && str(row['노출여부']).toUpperCase() !== 'Y') continue;
      const week = str(row['주차']);
      const keyword = str(row['키워드']);
      const meaning = str(row['한줄뜻']);
      if (!week || !keyword || !meaning) continue;
      const link = str(row['원본링크']);
      out.push({
        week,
        keyword,
        kind: str(row['구분']) || '트렌드',
        meaning,
        example: str(row['카톡예문']),
        link: /^https?:\/\//i.test(link) ? link : '',
      });
    } catch {
      // 깨진 행은 조용히 건너뛰어요
    }
  }
  return out;
}

export function normalizeQuiz(rows: Row[]): QuizQuestion[] {
  const out: QuizQuestion[] = [];
  for (const row of rows) {
    try {
      // `노출여부`가 N이면 숨겨요. 칸이 없거나 비어 있으면 보여줘요(예전 시트·폴백 호환).
      if (str(row['노출여부']).toUpperCase() === 'N') continue;
      const week = str(row['주차']);
      const no = toInt(row['번호']);
      const question = str(row['질문']);
      const options = [row['보기1'], row['보기2'], row['보기3'], row['보기4']].map(str);
      const answer = toInt(row['정답번호']);
      if (!week || no == null || !question) continue;
      if (options.some((o) => !o)) continue;
      if (answer == null || answer < 1 || answer > 4) continue;
      out.push({
        week,
        no,
        question,
        options: options as QuizQuestion['options'],
        answer,
        explanation: str(row['해설']),
        registeredAt: /^\d{4}-\d{2}-\d{2}/.exec(str(row['등록일']))?.[0],
      });
    } catch {
      // 깨진 행은 조용히 건너뛰어요
    }
  }
  return out;
}

function groupByWeek<T extends { week: string }>(items: T[]): Record<string, T[]> {
  const map: Record<string, T[]> = {};
  for (const item of items) (map[item.week] ??= []).push(item);
  return map;
}

export function buildContent(trends: Trend[], quiz: QuizQuestion[], source: ContentSource): Content {
  const trendsByWeek = groupByWeek(trends);
  const quizByWeek = groupByWeek(quiz);
  for (const week of Object.keys(quizByWeek)) quizByWeek[week].sort((a, b) => a.no - b.no);

  const trendWeeks = sortWeeksDesc(Object.keys(trendsByWeek));
  const quizWeeks = sortWeeksDesc(Object.keys(quizByWeek));
  const currentWeek = trendWeeks[0] ?? quizWeeks[0] ?? '';
  // 테스트는 최신 트렌드 주차와 같은 주차. 그 주차 문제가 아직 없으면 가장 최근 문제 세트.
  const quizWeek = quizByWeek[currentWeek] ? currentWeek : (quizWeeks[0] ?? currentWeek);

  return { weeks: trendWeeks, currentWeek, trendsByWeek, quizWeek, quizByWeek, source, fetchedAt: Date.now() };
}

/* ───────────── 폴백 ───────────── */

const fallbackTrends = () => normalizeTrends(fallbackData.trends as Row[], false);
const fallbackQuiz = () => normalizeQuiz(fallbackData.quiz as Row[]);

export function getFallbackContent(): Content {
  return buildContent(fallbackTrends(), fallbackQuiz(), 'fallback');
}

/* ───────────── 네트워크 ───────────── */

async function fetchViaFetch(sheet: string): Promise<GvizResponse> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(gvizUrl(sheet), { signal: controller.signal, cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return parseGvizText(await res.text());
  } finally {
    clearTimeout(timer);
  }
}

let jsonpSeq = 0;
/** fetch가 CORS 등으로 막힌 환경을 위한 JSONP(script 태그) 방식 */
function fetchViaJsonp(sheet: string): Promise<GvizResponse> {
  return new Promise((resolve, reject) => {
    const name = `__igdsGviz${Date.now()}_${jsonpSeq++}`;
    const win = window as unknown as Record<string, unknown>;
    const script = document.createElement('script');
    const done = () => {
      clearTimeout(timer);
      delete win[name];
      script.remove();
    };
    const timer = setTimeout(() => {
      done();
      reject(new Error('gviz JSONP timeout'));
    }, FETCH_TIMEOUT_MS);
    win[name] = (data: GvizResponse) => {
      done();
      resolve(data);
    };
    script.onerror = () => {
      done();
      reject(new Error('gviz JSONP load error'));
    };
    script.src = gvizUrl(sheet, name);
    document.head.appendChild(script);
  });
}

async function fetchSheetRows(sheet: string): Promise<Row[]> {
  let res: GvizResponse;
  try {
    res = await fetchViaFetch(sheet);
  } catch {
    res = await fetchViaJsonp(sheet);
  }
  return gvizToRows(res);
}

/* ───────────── 캐시 + 로드 ───────────── */

let memoryCache: Content | null = null;

function readSessionCache(): Content | null {
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Content;
    return parsed?.weeks && parsed.trendsByWeek && parsed.quizByWeek ? parsed : null;
  } catch {
    return null;
  }
}

function writeCache(content: Content) {
  memoryCache = content;
  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify(content));
  } catch {
    // 저장소를 못 쓰는 환경이면 메모리 캐시만 사용
  }
}

const isFresh = (c: Content | null): c is Content => c != null && Date.now() - c.fetchedAt < CACHE_TTL_MS;

/**
 * 콘텐츠를 불러와요. 절대 throw 하지 않아요(실패하면 폴백 데이터).
 * @param force true면 5분 캐시를 무시하고 시트를 다시 읽어요(새로고침 버튼).
 */
export async function loadContent({ force = false }: { force?: boolean } = {}): Promise<Content> {
  if (!force) {
    if (isFresh(memoryCache)) return memoryCache;
    const cached = readSessionCache();
    if (isFresh(cached)) {
      memoryCache = cached;
      return cached;
    }
  }

  const [trendsRes, quizRes] = await Promise.allSettled([
    fetchSheetRows(SHEET_TRENDS).then((rows) => normalizeTrends(rows, true)),
    fetchSheetRows(SHEET_QUIZ).then(normalizeQuiz),
  ]);

  const sheetTrends = trendsRes.status === 'fulfilled' && trendsRes.value.length > 0 ? trendsRes.value : null;
  const sheetQuiz = quizRes.status === 'fulfilled' && quizRes.value.length > 0 ? quizRes.value : null;

  if (import.meta.env.DEV) {
    console.info('[젊으니테스트] trends', sheetTrends?.length ?? '실패→폴백', sheetTrends ?? trendsRes);
    console.info('[젊으니테스트] quiz', sheetQuiz?.length ?? '실패→폴백', sheetQuiz ?? quizRes);
  }

  if (!sheetTrends && !sheetQuiz) {
    // 직전에 성공한 시트 데이터가 있으면 그걸 유지하고, 없으면 내장 폴백
    return memoryCache && memoryCache.source !== 'fallback'
      ? { ...memoryCache, source: 'partial' }
      : getFallbackContent();
  }

  const source: ContentSource = sheetTrends && sheetQuiz ? 'sheet' : 'partial';
  const content = buildContent(sheetTrends ?? fallbackTrends(), sheetQuiz ?? fallbackQuiz(), source);
  if (source === 'sheet') writeCache(content);
  return content;
}
