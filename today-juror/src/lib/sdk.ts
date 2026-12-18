// 앱인토스 SDK 호출은 모두 여기서 감싼다. 토스 앱 밖(브라우저)·구버전에서도 에러 없이 폴백한다.
import { Ads, getTossShareLink, Notification, setClipboardText, share } from "@apps-in-toss/web-framework";
import { AD_GROUP_ID } from "../config/ads";
import { NOTIFICATION_TEMPLATE_CODE } from "../config/notification";

const safe = <T,>(fn: () => T, fallback: T): T => {
  try {
    return fn();
  } catch {
    return fallback;
  }
};

/* ───────── 복사 / 공유 ───────── */

async function webCopy(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* 다음 방법 */
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await setClipboardText(text);
    return true;
  } catch {
    return webCopy(text);
  }
}

/** 미니앱으로 바로 들어오는 토스 공유 링크(intoss://앱이름). 토스 밖·실패 시 null. 한 번 만들면 재사용. */
const APP_DEEP_LINK = "intoss://one-minute-debate";
let shareLinkCache: string | null = null;
export async function getShareLink(): Promise<string | null> {
  if (shareLinkCache) return shareLinkCache;
  try {
    const link = await Promise.race([
      getTossShareLink(APP_DEEP_LINK),
      new Promise<never>((_, rej) => setTimeout(() => rej(new Error("timeout")), 3000)),
    ]);
    if (typeof link === "string" && link.startsWith("http")) shareLinkCache = link;
  } catch {
    /* 토스 밖 또는 구버전 */
  }
  return shareLinkCache;
}

/** 공유 시트. 미지원/실패면 복사로 폴백. 반환: 'shared' | 'copied' | 'failed' */
export async function shareText(text: string): Promise<"shared" | "copied" | "failed"> {
  try {
    await share({ message: text });
    return "shared";
  } catch {
    return (await copyText(text)) ? "copied" : "failed";
  }
}

/* ───────── 배너 광고 ───────── */

let bannerInit: Promise<boolean> | null = null;

function initBanner(): Promise<boolean> {
  if (bannerInit) return bannerInit;
  bannerInit = new Promise<boolean>((resolve) => {
    if (!safe(() => Ads.initializeBanner.isSupported(), false)) return resolve(false);
    try {
      Ads.initializeBanner({
        callbacks: {
          onInitialized: () => resolve(true),
          onInitializationFailed: () => resolve(false),
        },
      });
      setTimeout(() => resolve(false), 8000);
    } catch {
      resolve(false);
    }
  });
  return bannerInit;
}

/** 배너 부착. 실패·노필이면 onHide 호출. 반환값은 정리 함수. */
export function mountBanner(target: HTMLElement, onHide: () => void): () => void {
  let destroy: (() => void) | null = null;
  let cancelled = false;
  void initBanner().then((ok) => {
    if (cancelled) return;
    if (!ok || !safe(() => Ads.attachBanner.isSupported(), false)) return onHide();
    try {
      const r = Ads.attachBanner(AD_GROUP_ID.banner, target, {
        theme: "auto",
        tone: "blackAndWhite",
        variant: "expanded",
        callbacks: { onNoFill: onHide, onAdFailedToRender: onHide },
      });
      destroy = r.destroy;
    } catch {
      onHide();
    }
  });
  return () => {
    cancelled = true;
    try {
      destroy?.();
    } catch {
      /* 무시 */
    }
  };
}

/* ───────── 보상형 광고 ───────── */

export type RewardOutcome = "rewarded" | "dismissed" | "fallback";

/** load → loaded → show. userEarnedReward일 때만 'rewarded'. 미지원·실패는 'fallback'(그냥 열어 준다). */
export function watchRewardedAd(): Promise<RewardOutcome> {
  return new Promise((resolve) => {
    let done = false;
    const finish = (r: RewardOutcome) => {
      if (done) return;
      done = true;
      resolve(r);
    };
    const supported = safe(() => Ads.loadFullScreenAd.isSupported() && Ads.showFullScreenAd.isSupported(), false);
    if (!supported) return finish("fallback");

    const timer = setTimeout(() => finish("fallback"), 10000);
    try {
      const cleanupLoad = Ads.loadFullScreenAd({
        options: { adGroupId: AD_GROUP_ID.rewarded },
        onEvent: (e) => {
          if (e.type !== "loaded") return;
          clearTimeout(timer);
          safe(cleanupLoad, undefined);
          let earned = false;
          try {
            const cleanupShow = Ads.showFullScreenAd({
              options: { adGroupId: AD_GROUP_ID.rewarded },
              onEvent: (ev) => {
                const type = (ev as { type: string }).type;
                if (type === "userEarnedReward") earned = true;
                if (type === "failedToShow") {
                  safe(cleanupShow, undefined);
                  finish("fallback");
                }
                if (type === "dismissed") {
                  safe(cleanupShow, undefined);
                  finish(earned ? "rewarded" : "dismissed");
                }
              },
              onError: () => {
                safe(cleanupShow, undefined);
                finish("fallback");
              },
            });
          } catch {
            finish("fallback");
          }
        },
        onError: () => {
          clearTimeout(timer);
          safe(cleanupLoad, undefined);
          finish("fallback");
        },
      });
    } catch {
      clearTimeout(timer);
      finish("fallback");
    }
  });
}

/* ───────── 알림 동의(기능성 푸시) ───────── */

export const isNotificationSupported = () => safe(() => Notification.requestAgreement.isSupported(), false);

export type AgreementOutcome =
  | { type: "newAgreement" | "alreadyAgreed" | "agreementRejected" }
  | { type: "error"; message: string };

/** 반드시 사용자가 버튼을 눌렀을 때만 호출한다. */
export function requestNotificationAgreement(): Promise<AgreementOutcome> {
  return new Promise((resolve) => {
    try {
      const cleanup = Notification.requestAgreement({
        options: { templateCode: NOTIFICATION_TEMPLATE_CODE },
        onEvent: (result) => {
          safe(cleanup, undefined);
          resolve({ type: result.type });
        },
        onError: (error) => {
          safe(cleanup, undefined);
          const msg = error instanceof Error ? error.message : String(error);
          resolve({ type: "error", message: msg || "지금은 알림을 신청할 수 없어요. 잠시 후 다시 시도해 주세요." });
        },
      });
    } catch (e) {
      resolve({ type: "error", message: e instanceof Error ? e.message : "지금은 알림을 신청할 수 없어요." });
    }
  });
}
