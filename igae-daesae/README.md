# 젊으니테스트

유행어로 알아보는 내 트렌드 나이 — 앱인토스(Apps in Toss) 미니앱.
매주 바뀌는 5문항 테스트 → 트렌드 나이 결과 → 이번 주 유행어·챌린지 카드와 카톡 예문 → 월·목 알림.

- React 18 + TypeScript + Vite, TDS(`@toss/tds-mobile`), `@apps-in-toss/web-framework` 3.x
- 서버·DB·로그인 없음. 콘텐츠는 구글 시트(gviz)에서 읽고, 실패하면 `src/data/fallback.json`을 보여줘요.

## 실행

Node 24 이상이 필요해요.

```sh
npm install
npm run dev     # 브라우저 개발 (SDK는 devtools mock으로 치환, 우하단 AIT 패널)
npm run build   # dist/ + igae-daesae.ait 생성
npm run deploy  # 콘솔에 업로드 (ait deploy)
```

## 구조

```
apps-in-toss.config.ts     앱 ID(igae-daesae), 권한(clipboard write)
src/config/ads.ts          광고 그룹 ID (지금은 공식 테스트 ID)
src/config/notification.ts 알림 템플릿 코드 (자리표시자)
src/data/fallback.json     시트를 못 읽을 때 쓰는 내장 데이터
src/lib/sheet.ts           gviz fetch(+JSONP) · 파싱 · 주차 정렬 · 5분 캐시 · 폴백
src/lib/quiz.ts            채점, 트렌드 나이, 공유 문구, 문제↔트렌드 카드 연결
src/lib/rewardedAd.ts      보상형 광고 load → show → load
src/lib/platform.ts        클립보드 · 외부 링크 · 공유 (실패 시 대체 동작)
src/screens/               QuizTab(인트로·문제·결과·해설) / TrendsTab / AlarmTab
src/components/            TabBar, TrendCard, BannerAd, SkeletonCards
```

## 콘텐츠 업데이트 (재검수 불필요)

스프레드시트 `요즘뭐떠_토스미니앱_DB`의 두 탭만 고치면 돼요. 시트는 **링크가 있는 모든 사용자 - 뷰어**로 공유되어 있어야 해요.

| 탭 | 컬럼(1행 헤더, 순서 고정) |
| --- | --- |
| `trends` | 주차 · 키워드 · 구분 · 한줄뜻 · 카톡예문 · 원본링크 · 노출여부 · 등록일 |
| `quiz` | 주차 · 번호 · 질문 · 보기1~4 · 정답번호 · 해설 |

- `주차`는 `2026-12-2W` 형식. 가장 최근 주차가 기본 화면, 그 이전은 "지난주 트렌드"로 가요.
- `노출여부`가 `Y`인 행만 보여요. 값이 비었거나 형식이 깨진 행은 건너뛰어요.
- 테스트 문제는 최신 트렌드 주차와 같은 `주차`로 넣어야 연결돼요.

## 출시 전 체크

1. `src/config/ads.ts` — 콘솔에서 발급한 광고 그룹 ID로 교체 (테스트는 반드시 테스트 ID로만)
2. `src/config/notification.ts` — 콘솔 > 미니앱 > 스마트발송 템플릿 코드로 교체
3. 콘솔 미니앱 정보에 한글 이름 '젊으니테스트'·로고 등록, 앱 ID가 `igae-daesae`인지 확인
4. 샌드박스/실기기에서 보상형 광고(보상 이벤트)·배너·알림 동의·공유 시트 확인

> 개발용 devtools mock의 `Ads.showFullScreenAd`는 보상 이벤트 없이 닫힘(`dismissed`)만 내보내요.
> 그래서 브라우저 개발 모드에서는 "광고를 끝까지 보면 열려요" 안내가 뜨는 게 정상이에요.
> 해설·아카이브 화면을 보려면 AIT 패널 Presets에서 `ads-no-fill`을 켜면(광고 실패 → 바로 열림) 돼요.
