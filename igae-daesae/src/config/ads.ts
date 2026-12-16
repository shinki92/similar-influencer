/**
 * 앱인토스 인앱 광고 그룹 ID
 *
 * ⚠️ rewarded·banner는 콘솔에서 발급한 **실제(출시용) ID**예요.
 *    개발·QA 빌드에서는 공식 테스트 ID(ait-ad-test-rewarded-id / ait-ad-test-banner-id)로
 *    바꿔서 써야 해요 (실제 광고 ID로 테스트하면 정책 위반).
 */
export const AD_GROUP_IDS = {
  /** 보상형(리워드): 오답·해설 보기, 지난주 아카이브 열기 */
  rewarded: 'ait.v2.live.4c8c558f86764c2d',
  /** 전면형: 이번 버전에서는 사용하지 않아요(테스트 흐름을 끊지 않기 위해). */
  interstitial: 'ait-ad-test-interstitial-id',
  /** 배너(리스트형): 트렌드 탭 리스트 맨 아래 */
  banner: 'ait.v2.live.c88bda48ce0d446c',
} as const;

/** 광고 로드를 기다리는 최대 시간(ms). 넘으면 광고 없이 기능을 열어줘요. */
export const AD_LOAD_TIMEOUT_MS = 5000;
