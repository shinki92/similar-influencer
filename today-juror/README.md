# 1분 토론 · 나만 그래? (one-minute-debate) — 앱인토스 미니앱

매일 1건 현실 논쟁에 투표하고, 전체 비율과 세대·성별 교차 비율을 보는 투표형 미니앱.

## 실행

Node.js 24 이상이 필요하다.

```bash
npm install
npm run dev          # 로컬 개발(.env 없으면 데모 모드)
npm run build:demo   # 테스트용 빌드 → one-minute-debate.ait (Supabase 없이 내장 데이터, '데모 데이터' 배지)
npm run build        # 실서비스 빌드 — .env 에 Supabase 값이 없으면 일부러 실패한다
```

## 토스에 테스트 올리기

1. 앱인토스 콘솔에서 미니앱 등록(앱 이름 = `apps-in-toss.config.ts` 의 `appName`, 현재 `one-minute-debate`)
2. `npm run build:demo` → 생성된 `one-minute-debate.ait` 를 콘솔에 업로드, 또는
   `npx ait token add dev --api-key <콘솔 API 키>` 후 `npx ait deploy --profile dev`
3. 콘솔이 안내하는 테스트 진입 방식으로 토스 앱에서 확인

## 출시 전 교체할 것

| 위치 | 내용 |
| --- | --- |
| `src/config/ads.ts` | 테스트 광고 ID → 콘솔 발급 광고 그룹 ID |
| `src/config/notification.ts` | `REPLACE_WITH_CONSOLE_TEMPLATE_CODE` → 스마트발송 템플릿 코드 |
| `.env` | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (anon 키만) |
| Supabase SQL Editor | `supabase/schema.sql` 실행 |

## 구조

- `src/lib/store.ts` — 저장소 인터페이스, `demoStore`(내장 7일치) / `remoteStore`(Supabase)
- `src/lib/demoSeed.ts` — 결정적 데모 집계(새로고침해도 같은 숫자)
- `src/lib/sdk.ts` — 광고·알림·복사·공유 SDK 래퍼(토스 앱 밖에서는 자동 폴백)
- `src/screens/` — 탭 3개(오늘의 재판 / 지난 판결 / 아침 알림)
