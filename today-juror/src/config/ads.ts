// 광고 그룹 ID — 이 파일 한 곳에서만 관리한다.
// ⚠️ 지금 값은 개발·QA용 테스트 ID다. 출시 전 앱인토스 콘솔에서 발급한 광고 그룹 ID로 교체할 것.
//    실제 광고 ID로 테스트하면 정책 위반이다.
export const AD_GROUP_ID = {
  banner: "ait-ad-test-banner-id",
  rewarded: "ait-ad-test-rewarded-id",
} as const;

/** true면 한 줄 변론 '작성'은 보상형 광고 시청 후 열린다(목록 열람은 항상 무료). */
export const COMMENT_WRITE_REQUIRES_AD = true;
