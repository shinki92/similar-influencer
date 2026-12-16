import { useToast } from '@toss/tds-mobile';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AD_GROUP_IDS } from '../config/ads';
import {
  isRewardedAdUnavailableNow,
  preloadRewardedAd,
  showRewardedAd,
  subscribeRewardedAdAvailability,
} from './rewardedAd';

/**
 * "광고 보고 ○○ 보기" 버튼용 훅.
 * - 보상을 받으면 onUnlock 실행
 * - 광고를 쓸 수 없으면(미지원·재고 없음·오류) 막지 않고 바로 onUnlock + 안내 토스트 한 줄
 * - 중간에 닫으면 열지 않고 안내만
 * - 광고가 제한됐거나 방금 실패했으면 adFree=true → 버튼에서 "광고 보고"를 빼고 바로 열어줘요
 */
export function useRewardGate(onUnlock: () => void, labels: { unavailable: string; dismissed: string }) {
  const { openToast } = useToast();
  const [pending, setPending] = useState(false);
  const busy = useRef(false);
  const adFree = useSyncExternalStore(subscribeRewardedAdAvailability, isRewardedAdUnavailableNow);

  useEffect(() => {
    preloadRewardedAd(AD_GROUP_IDS.rewarded);
  }, []);

  const request = useCallback(async () => {
    if (busy.current) return;
    if (isRewardedAdUnavailableNow()) {
      onUnlock(); // 광고 없이 바로 열기 (안내 토스트도 띄우지 않아요)
      return;
    }
    busy.current = true;
    setPending(true);
    let result: Awaited<ReturnType<typeof showRewardedAd>> = 'unavailable';
    try {
      result = await showRewardedAd(AD_GROUP_IDS.rewarded);
    } catch {
      result = 'unavailable';
    }
    busy.current = false;
    setPending(false);

    if (result === 'dismissed') {
      openToast(labels.dismissed);
      return;
    }
    if (result === 'unavailable') openToast(labels.unavailable);
    onUnlock();
  }, [labels.dismissed, labels.unavailable, onUnlock, openToast]);

  return { request, pending, adFree };
}
