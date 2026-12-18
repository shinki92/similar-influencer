import { fileURLToPath } from "node:url";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

import aitDevtools from "@apps-in-toss/devtools/unplugin";

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const hasSupabase = Boolean(env.VITE_SUPABASE_URL?.trim() && env.VITE_SUPABASE_ANON_KEY?.trim());

  // 실서비스 빌드에 가짜(데모) 데이터가 섞여 나가는 사고 방지:
  // production 빌드는 Supabase 값이 있어야 한다. 테스트용 데모 빌드는 `npm run build:demo`.
  if (command === "build" && mode === "production" && !hasSupabase) {
    throw new Error(
      "[오늘의배심원] .env 에 VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY 가 없습니다. " +
        "데모(테스트) 빌드는 `npm run build:demo` 를 사용하세요.",
    );
  }

  return {
    plugins: [aitDevtools.vite(), react()],
    // `--mode preview`: 토스 밖(브라우저) 미리보기. TDS 래퍼만 대체한다.
    resolve:
      mode === "preview"
        ? { alias: { "@toss/tds-mobile-ait": fileURLToPath(new URL("./src/preview/tdsStub.tsx", import.meta.url)) } }
        : undefined,
  };
});
