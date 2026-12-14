import { Ads } from '@apps-in-toss/web-framework';
import { useEffect, useRef, useState } from 'react';
import { AD_GROUP_IDS } from '../config/ads';

function isBannerSupported(): boolean {
  try {
    return Ads.initializeBanner.isSupported() && Ads.attachBanner.isSupported();
  } catch {
    return false;
  }
}

let initPromise: Promise<void> | null = null;

/** 배너 SDK는 앱에서 한 번만 초기화해요. */
function initializeBannerOnce(): Promise<void> {
  if (!initPromise) {
    initPromise = new Promise<void>((resolve, reject) => {
      try {
        Ads.initializeBanner({
          callbacks: {
            onInitialized: () => resolve(),
            onInitializationFailed: (error) => reject(error),
          },
        });
      } catch (error) {
        reject(error);
      }
    }).catch((error) => {
      initPromise = null; // 다음 진입 때 다시 시도
      throw error;
    });
  }
  return initPromise;
}

/**
 * 리스트 맨 아래에 인라인으로 붙는 배너 광고.
 * - 광고가 없거나(onNoFill) 렌더에 실패하면 영역 자체를 없애서 레이아웃이 무너지지 않아요.
 * - 언마운트(탭 이동) 시 destroy 해서 중복 부착을 막아요.
 */
export function BannerAd() {
  const slotRef = useRef<HTMLDivElement>(null);
  const [hidden, setHidden] = useState(() => !isBannerSupported());

  useEffect(() => {
    if (!isBannerSupported()) return;
    let cancelled = false;
    let destroy: (() => void) | undefined;

    initializeBannerOnce()
      .then(() => {
        const target = slotRef.current;
        if (cancelled || !target) return;
        const attached = Ads.attachBanner(AD_GROUP_IDS.banner, target, {
          theme: 'auto',
          tone: 'blackAndWhite',
          variant: 'expanded',
          callbacks: {
            onNoFill: () => setHidden(true),
            onAdFailedToRender: () => setHidden(true),
          },
        });
        destroy = attached?.destroy;
      })
      .catch(() => {
        if (!cancelled) setHidden(true);
      });

    return () => {
      cancelled = true;
      try {
        destroy?.();
      } catch {
        // noop
      }
    };
  }, []);

  if (hidden) return null;

  return (
    <aside className="banner-wrap" aria-label="광고">
      {/* 컨테이너 안은 반드시 비워 둬요 (SDK가 채움) */}
      <div ref={slotRef} className="banner-slot" />
    </aside>
  );
}
