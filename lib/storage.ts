import fs from "fs";
import path from "path";
import { hasSupabase, getSupabaseAdmin } from "./supabase";

// =====================================================
// 저장소: Supabase(우선) 또는 로컬 파일(폴백)
// 환경변수(NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY)가
// 있으면 Supabase를, 없으면 data/*.json 파일을 사용합니다.
// 모든 함수는 async 입니다.
// =====================================================

const DATA_DIR = path.join(process.cwd(), "data");
const HISTORY_FILE = path.join(DATA_DIR, "history.json");
const CACHE_FILE = path.join(DATA_DIR, "cache.json");
const YT_TRACKING_FILE = path.join(DATA_DIR, "yt_tracking.json");

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
}
function readJson(filePath: string): Record<string, unknown> {
  ensureDataDir();
  if (!fs.existsSync(filePath)) return {};
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf-8"));
  } catch {
    return {};
  }
}
function writeJson(filePath: string, data: unknown) {
  ensureDataDir();
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
}

// =====================================================
// 검색 기록
// =====================================================

export interface HistoryEntry {
  id: string;
  username: string;
  results: unknown;
  searched_at: string;
}
interface HistoryStore {
  [bizCode: string]: HistoryEntry[];
}

export async function saveSearchHistory(
  bizCode: string,
  username: string,
  results: unknown
): Promise<void> {
  if (hasSupabase()) {
    const db = getSupabaseAdmin();
    await db.from("search_history").insert({
      biz_code: bizCode,
      username,
      results,
    });
    // 최근 50개만 유지 - 오래된 것 삭제
    const { data } = await db
      .from("search_history")
      .select("id")
      .eq("biz_code", bizCode)
      .order("searched_at", { ascending: false })
      .range(50, 1000);
    if (data && data.length > 0) {
      await db
        .from("search_history")
        .delete()
        .in("id", data.map((r) => r.id));
    }
    return;
  }

  // 파일 폴백
  const store = readJson(HISTORY_FILE) as HistoryStore;
  if (!store[bizCode]) store[bizCode] = [];
  store[bizCode].push({
    id: crypto.randomUUID(),
    username,
    results,
    searched_at: new Date().toISOString(),
  });
  if (store[bizCode].length > 50) store[bizCode] = store[bizCode].slice(-50);
  writeJson(HISTORY_FILE, store);
}

export async function getSearchHistory(bizCode: string): Promise<HistoryEntry[]> {
  if (hasSupabase()) {
    const db = getSupabaseAdmin();
    const { data } = await db
      .from("search_history")
      .select("id, username, results, searched_at")
      .eq("biz_code", bizCode)
      .order("searched_at", { ascending: false })
      .limit(50);
    return (data as HistoryEntry[]) || [];
  }

  const store = readJson(HISTORY_FILE) as HistoryStore;
  return (store[bizCode] || []).sort(
    (a, b) => new Date(b.searched_at).getTime() - new Date(a.searched_at).getTime()
  );
}

export async function getLatestSearchResult(
  bizCode: string
): Promise<HistoryEntry | null> {
  const history = await getSearchHistory(bizCode);
  return history[0] || null;
}

export async function getSearchResultById(
  bizCode: string,
  searchId: string
): Promise<HistoryEntry | null> {
  if (hasSupabase()) {
    const db = getSupabaseAdmin();
    const { data } = await db
      .from("search_history")
      .select("id, username, results, searched_at")
      .eq("biz_code", bizCode)
      .eq("id", searchId)
      .maybeSingle();
    return (data as HistoryEntry) || null;
  }
  const history = await getSearchHistory(bizCode);
  return history.find((h) => h.id === searchId) || null;
}

// =====================================================
// 인스타그램 프로필 캐시 (24시간)
// =====================================================

export interface CacheEntry {
  profile_data: unknown;
  posts_data: unknown;
  cached_at: string;
}
interface CacheStore {
  [username: string]: CacheEntry;
}
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

export async function getCachedProfile(
  username: string
): Promise<CacheEntry | null> {
  if (hasSupabase()) {
    const db = getSupabaseAdmin();
    const { data } = await db
      .from("instagram_cache")
      .select("profile_data, posts_data, cached_at")
      .eq("username", username)
      .maybeSingle();
    if (!data) return null;
    if (Date.now() - new Date(data.cached_at).getTime() > CACHE_TTL_MS) return null;
    return data as CacheEntry;
  }

  const store = readJson(CACHE_FILE) as CacheStore;
  const entry = store[username];
  if (!entry) return null;
  if (Date.now() - new Date(entry.cached_at).getTime() > CACHE_TTL_MS) return null;
  return entry;
}

export async function setCachedProfile(
  username: string,
  profileData: unknown,
  postsData: unknown
): Promise<void> {
  if (hasSupabase()) {
    const db = getSupabaseAdmin();
    await db.from("instagram_cache").upsert({
      username,
      profile_data: profileData,
      posts_data: postsData,
      cached_at: new Date().toISOString(),
    });
    return;
  }

  const store = readJson(CACHE_FILE) as CacheStore;
  store[username] = {
    profile_data: profileData,
    posts_data: postsData,
    cached_at: new Date().toISOString(),
  };
  writeJson(CACHE_FILE, store);
}

// =====================================================
// 유튜브 채널 성장 추적
// =====================================================

export interface YTSnapshot {
  date: string;
  subscriberCount: number;
  videoCount: number;
  viewCount: number;
}
export interface YTTrackingEntry {
  channelId: string;
  title: string;
  thumbnail: string;
  customUrl: string | null;
  snapshots: YTSnapshot[];
  addedAt: string;
  bizCode: string;
}
interface YTTrackingStore {
  [key: string]: YTTrackingEntry; // key: bizCode__channelId
}
function trackingKey(bizCode: string, channelId: string) {
  return `${bizCode}__${channelId}`;
}

interface TrackedChannelInput {
  channelId: string;
  title: string;
  thumbnail: string;
  customUrl: string | null;
  subscriberCount: number;
  videoCount: number;
  viewCount: number;
}

export async function addChannelToTracking(
  bizCode: string,
  channel: TrackedChannelInput
): Promise<void> {
  const now = new Date().toISOString();
  const snapshot: YTSnapshot = {
    date: now,
    subscriberCount: channel.subscriberCount,
    videoCount: channel.videoCount,
    viewCount: channel.viewCount,
  };

  if (hasSupabase()) {
    const db = getSupabaseAdmin();
    // 기존 항목 조회
    const { data: existing } = await db
      .from("yt_tracking")
      .select("snapshots")
      .eq("biz_code", bizCode)
      .eq("channel_id", channel.channelId)
      .maybeSingle();

    let snapshots: YTSnapshot[] = [snapshot];
    if (existing?.snapshots) {
      snapshots = [...(existing.snapshots as YTSnapshot[]), snapshot];
      if (snapshots.length > 30) snapshots = snapshots.slice(-30);
    }

    await db.from("yt_tracking").upsert(
      {
        biz_code: bizCode,
        channel_id: channel.channelId,
        title: channel.title,
        thumbnail: channel.thumbnail,
        custom_url: channel.customUrl,
        snapshots,
        // added_at 은 최초 insert 시 DB 기본값 유지 (upsert에서 넣지 않음)
      },
      { onConflict: "biz_code,channel_id" }
    );
    return;
  }

  // 파일 폴백
  const store = readJson(YT_TRACKING_FILE) as YTTrackingStore;
  const key = trackingKey(bizCode, channel.channelId);
  if (store[key]) {
    store[key].snapshots.push(snapshot);
    if (store[key].snapshots.length > 30) {
      store[key].snapshots = store[key].snapshots.slice(-30);
    }
  } else {
    store[key] = {
      channelId: channel.channelId,
      title: channel.title,
      thumbnail: channel.thumbnail,
      customUrl: channel.customUrl,
      snapshots: [snapshot],
      addedAt: now,
      bizCode,
    };
  }
  writeJson(YT_TRACKING_FILE, store);
}

export async function getTrackedChannels(
  bizCode: string
): Promise<YTTrackingEntry[]> {
  if (hasSupabase()) {
    const db = getSupabaseAdmin();
    const { data } = await db
      .from("yt_tracking")
      .select("channel_id, title, thumbnail, custom_url, snapshots, added_at")
      .eq("biz_code", bizCode)
      .order("added_at", { ascending: false });
    return (data || []).map((r) => ({
      channelId: r.channel_id,
      title: r.title,
      thumbnail: r.thumbnail,
      customUrl: r.custom_url,
      snapshots: (r.snapshots as YTSnapshot[]) || [],
      addedAt: r.added_at,
      bizCode,
    }));
  }

  const store = readJson(YT_TRACKING_FILE) as YTTrackingStore;
  return Object.values(store)
    .filter((e) => e.bizCode === bizCode)
    .sort((a, b) => new Date(b.addedAt).getTime() - new Date(a.addedAt).getTime());
}

export async function removeTrackedChannel(
  bizCode: string,
  channelId: string
): Promise<void> {
  if (hasSupabase()) {
    const db = getSupabaseAdmin();
    await db
      .from("yt_tracking")
      .delete()
      .eq("biz_code", bizCode)
      .eq("channel_id", channelId);
    return;
  }

  const store = readJson(YT_TRACKING_FILE) as YTTrackingStore;
  delete store[trackingKey(bizCode, channelId)];
  writeJson(YT_TRACKING_FILE, store);
}
