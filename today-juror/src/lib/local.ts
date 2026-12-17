// localStorage 래퍼.
// 개인 관련 값은 기기 id(juror.deviceId)와 프로필(juror.profile) 두 가지뿐이고,
// 나머지 키는 화면 상태(투표 여부·잠금 해제·알림 동의·공감 이력·재전송 대기열·데모 데이터)다.
import type { Profile } from "./types";

const PREFIX = "juror.";

export function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw == null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

export function writeJSON(key: string, value: unknown): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    /* 저장소 꽉 참/비활성 → 무시 */
  }
}

function uuid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

export function getDeviceId(): string {
  let id = readJSON<string | null>("deviceId", null);
  if (!id) {
    id = uuid();
    writeJSON("deviceId", id);
  }
  return id;
}

export const getProfile = () => readJSON<Profile | null>("profile", null);
export const saveProfile = (p: Profile) => writeJSON("profile", p);

/** 이 기기에서 이 재판에 투표한 선택지 */
export const getVotedOption = (topicId: string) => readJSON<number | null>(`voted:${topicId}`, null);
export const setVotedOption = (topicId: string, option: number) => writeJSON(`voted:${topicId}`, option);

/** 보상형 광고로 잠금 해제한 재판 */
export const isUnlocked = (topicId: string) => readJSON<boolean>(`unlocked:${topicId}`, false);
export const setUnlocked = (topicId: string) => writeJSON(`unlocked:${topicId}`, true);

/** 공감 누른 변론 id 목록 */
export const getLiked = () => readJSON<string[]>("liked", []);
export const addLiked = (id: string) => writeJSON("liked", Array.from(new Set([...getLiked(), id])));

/** 내가 쓴 변론(재판 id → 본문). 한 재판에 한 마디라 본문으로 "내 한마디"를 표시한다. */
export const getMyComment = (topicId: string) => readJSON<Record<string, string>>("myComments", {})[topicId] ?? null;
export const setMyComment = (topicId: string, body: string) =>
  writeJSON("myComments", { ...readJSON<Record<string, string>>("myComments", {}), [topicId]: body });

export const getNotifyAgreed = () => readJSON<boolean>("notifyAgreed", false);
export const setNotifyAgreed = (v: boolean) => writeJSON("notifyAgreed", v);
