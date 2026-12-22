/**
 * 결과 공유 링크의 미리보기 이미지(트렌드 나이 연령대별 6장: 10대~60대).
 * 저장소의 igae-daesae/og/age-{나이}.png 를 공개 주소로 불러와요.
 * ⚠️ 저장소를 비공개로 바꾸거나 브랜치를 지우면 이미지가 안 보여요(공유 자체는 그대로 동작).
 */
const OG_IMAGE_BASE =
  'https://raw.githubusercontent.com/shinki92/similar-influencer/claude/epic-goodall-jeslt6/igae-daesae/og';

const AGES = [10, 20, 30, 40, 50, 60];

export function ogImageForAge(age: number): string | undefined {
  return AGES.includes(age) ? `${OG_IMAGE_BASE}/age-${age}.png` : undefined;
}
