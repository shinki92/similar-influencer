import { defineConfig } from "@apps-in-toss/web-framework/config";

// appName 은 앱인토스 콘솔에 등록한 앱 이름(영문 id)과 같아야 한다. 화면 표시 이름 '오늘의배심원'은 콘솔에서 설정.
export default defineConfig({
  appName: "today-juror",
  // 판결 카드 복사(setClipboardText)용
  permissions: [{ name: "clipboard", access: "write" }],
  webBundleDir: "dist",
});
