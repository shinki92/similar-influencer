import { defineConfig } from '@apps-in-toss/web-framework/config';

/**
 * 젊으니테스트 — 유행어로 알아보는 내 트렌드 나이
 *
 * - appName: 앱인토스 콘솔에 등록하는 영문 앱 ID예요(딥링크 intoss://igae-daesae 에 쓰여요).
 *   화면에 보이는 한글 이름 '젊으니테스트'와 로고는 콘솔 > 미니앱 정보에서 등록해요.
 * - brand.primaryColor 는 SDK 3.x에서 deprecated(공통 UI가 기본 토스 블루 #3182F6 사용)라 넣지 않았어요.
 * - clipboard(write): 결과·예문 복사에만 사용해요. 읽기 권한은 요청하지 않아요.
 */
export default defineConfig({
  appName: 'igae-daesae',
  permissions: [{ name: 'clipboard', access: 'write' }],
  navigationBar: {
    withBackButton: true,
    withHomeButton: false,
    withTitle: true,
  },
  webBundleDir: 'dist',
});
