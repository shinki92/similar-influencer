// 광고 그룹 ID — 이 파일 한 곳에서만 관리한다.
// 콘솔에서 발급받은 실제 광고 그룹 ID를 넣는다. 비워 두면 광고 없이 동작한다(배너 숨김, 또래 비율·발언은 바로 열림).
// ⚠️ 테스트 ID(ait-ad-test-*)로 검수에 올리면 반려된다. 실제 ID로 테스트하는 것은 정책 위반이다.
export const AD_GROUP_ID = {
  banner: "ait.v2.live.9c54635f4ec14f9f",
  rewarded: "ait.v2.live.1aa2fd2cc40b43a1",
} as const;

const isReal = (id: string) => id.startsWith("ait.v2.live.");
export const BANNER_ENABLED = isReal(AD_GROUP_ID.banner);
export const REWARDED_ENABLED = isReal(AD_GROUP_ID.rewarded);

/** true면 한 줄 발언 '작성'은 보상형 광고 시청 후 열린다(목록 열람은 항상 무료). 보상형 광고가 없으면 자동으로 무료. */
export const COMMENT_WRITE_REQUIRES_AD = REWARDED_ENABLED;
