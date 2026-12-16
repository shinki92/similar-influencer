/**
 * 보상형(리워드) 광고: load → show → (다음 광고) load
 *
 * 원칙
 * - `userEarnedReward` 이벤트가 왔을 때만 'rewarded'. `dismissed`만으로는 열어주지 않아요.
 * - 미지원·로드 실패·표시 실패는 'unavailable' → 호출한 쪽에서 광고 없이 기능을 열어줘요.
 *   (핵심 기능이 광고에 종속되면 안 돼요 — 검수 기준)
 * - 같은 adGroupId는 동시에 하나만 로드해요.
 */
import { Ads } from '@apps-in-toss/web-framework';
import { AD_LOAD_TIMEOUT_MS } from '../config/ads';

export type RewardedAdResult = 'rewarded' | 'dismissed' | 'unavailable';

interface Slot {
  status: 'idle' | 'loading' | 'loaded';
  waiters: ((loaded: boolean) => void)[];
  cleanupLoad?: () => void;
}

const slots = new Map<string, Slot>();

/**
 * 광고 사용 불가 상태.
 * - 'restricted': 광고가 제한된 지면(에러 1005 등) → 이번 세션에서는 다시 요청하지 않아요.
 * - 'cooldown': 일시 실패 → 잠깐 동안 재요청하지 않아요(짧은 간격 반복 요청 금지).
 */
const LOAD_RETRY_COOLDOWN_MS = 60_000;
let restricted = false;
let cooldownUntil = 0;
const listeners = new Set<() => void>();

function isRestrictedError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return String(error ?? '').includes('1005');
  const e = error as { code?: unknown; message?: unknown };
  return String(e.code ?? '') === '1005' || String(e.message ?? '').includes('1005');
}

function markLoadFailed(error: unknown) {
  if (isRestrictedError(error)) restricted = true;
  else cooldownUntil = Date.now() + LOAD_RETRY_COOLDOWN_MS;
  listeners.forEach((fn) => fn());
}

/** 지금은 광고 없이 바로 열어줘야 하는 상태인지 (미지원·제한·최근 실패). */
export function isRewardedAdUnavailableNow(): boolean {
  return restricted || Date.now() < cooldownUntil || !isRewardedAdSupported();
}

export function subscribeRewardedAdAvailability(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

function getSlot(adGroupId: string): Slot {
  let slot = slots.get(adGroupId);
  if (!slot) {
    slot = { status: 'idle', waiters: [] };
    slots.set(adGroupId, slot);
  }
  return slot;
}

export function isRewardedAdSupported(): boolean {
  try {
    return Ads.loadFullScreenAd.isSupported() && Ads.showFullScreenAd.isSupported();
  } catch {
    return false;
  }
}

function settleLoad(slot: Slot, loaded: boolean) {
  slot.status = loaded ? 'loaded' : 'idle';
  if (!loaded) {
    try {
      slot.cleanupLoad?.();
    } catch {
      // noop
    }
    slot.cleanupLoad = undefined;
  }
  const waiters = slot.waiters;
  slot.waiters = [];
  waiters.forEach((resolve) => resolve(loaded));
}

/** 광고를 미리 불러와요. 이미 로딩 중이거나 로드됐으면 아무 것도 하지 않아요. */
export function preloadRewardedAd(adGroupId: string): void {
  const slot = getSlot(adGroupId);
  if (slot.status !== 'idle' || !isRewardedAdSupported()) return;
  if (restricted || Date.now() < cooldownUntil) return;
  slot.status = 'loading';
  try {
    slot.cleanupLoad = Ads.loadFullScreenAd({
      options: { adGroupId },
      onEvent: (event) => {
        if (event.type === 'loaded') settleLoad(slot, true);
      },
      onError: (error) => {
        markLoadFailed(error);
        settleLoad(slot, false);
      },
    });
  } catch (error) {
    markLoadFailed(error);
    settleLoad(slot, false);
  }
}

function waitUntilLoaded(adGroupId: string): Promise<boolean> {
  const slot = getSlot(adGroupId);
  if (slot.status === 'loaded') return Promise.resolve(true);
  preloadRewardedAd(adGroupId);
  if (slot.status === 'idle') return Promise.resolve(false);
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      slot.waiters = slot.waiters.filter((w) => w !== onLoaded);
      settleLoad(slot, false); // 응답 없는 로드는 정리 → 다음 시도 때 새로 로드
      resolve(false);
    }, AD_LOAD_TIMEOUT_MS);
    const onLoaded = (loaded: boolean) => {
      clearTimeout(timer);
      resolve(loaded);
    };
    slot.waiters.push(onLoaded);
  });
}

/** 광고가 화면에 뜨기까지 기다리는 최대 시간. 넘으면 표시 실패로 봐요. */
const SHOW_START_TIMEOUT_MS = 8000;

export async function showRewardedAd(adGroupId: string): Promise<RewardedAdResult> {
  if (!isRewardedAdSupported()) return 'unavailable';
  if (!(await waitUntilLoaded(adGroupId))) return 'unavailable';

  const slot = getSlot(adGroupId);

  const result = await new Promise<RewardedAdResult>((resolve) => {
    let earned = false;
    let started = false;
    let finished = false;
    let cleanupShow: (() => void) | undefined;

    const finish = (value: RewardedAdResult) => {
      if (finished) return;
      finished = true;
      clearTimeout(startTimer);
      try {
        cleanupShow?.();
      } catch {
        // noop
      }
      resolve(value);
    };

    const startTimer = setTimeout(() => {
      if (!started) finish('unavailable');
    }, SHOW_START_TIMEOUT_MS);

    try {
      cleanupShow = Ads.showFullScreenAd({
        options: { adGroupId },
        onEvent: (event) => {
          switch (event.type) {
            case 'show':
            case 'impression':
              started = true;
              break;
            case 'userEarnedReward':
              started = true;
              earned = true;
              break;
            case 'failedToShow':
              markLoadFailed(event);
              finish('unavailable');
              break;
            case 'dismissed':
              // 보상 이벤트가 닫힘 직후에 도착하는 경우를 위해 한 박자 기다려요
              setTimeout(() => finish(earned ? 'rewarded' : 'dismissed'), 300);
              break;
          }
        },
        onError: (error) => {
          if (!earned) markLoadFailed(error);
          finish(earned ? 'rewarded' : 'unavailable');
        },
      });
    } catch {
      finish('unavailable');
    }
  });

  // 한 번 표시한 광고는 재사용할 수 없어요 → 다음 광고를 미리 로드
  try {
    slot.cleanupLoad?.();
  } catch {
    // noop
  }
  slot.cleanupLoad = undefined;
  slot.status = 'idle';
  preloadRewardedAd(adGroupId);

  return result;
}
