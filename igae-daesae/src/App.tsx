import { closeView, graniteEvent } from '@apps-in-toss/web-framework';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import './App.css';
import { TabBar, type TabId } from './components/TabBar';
import { loadContent, sortWeeksDesc } from './lib/sheet';
import { buildQuizPool, pickQuizSet } from './lib/quiz';
import type { Content, QuizQuestion, Trend } from './lib/types';
import { NOTIFICATION_ENABLED } from './config/notification';
import { AlarmTab } from './screens/AlarmTab';
import { QuizTab, type QuizStage } from './screens/QuizTab';
import { TrendsTab } from './screens/TrendsTab';

/**
 * 화면 상태. 라우터 없이 history.state에만 실어서
 * 토스 내비게이션 바의 뒤로가기로 이전 문제·이전 화면에 돌아갈 수 있어요.
 * depth는 첫 화면에서 몇 번 앞으로 이동했는지예요. 0이면 첫 화면이라 뒤로가기 시 미니앱을 닫아요.
 */
interface Route {
  tab: TabId;
  stage: QuizStage;
  index: number;
  depth?: number;
}

const HOME: Route = { tab: 'quiz', stage: 'intro', index: 0 };

function isRoute(value: unknown): value is Route {
  const r = value as Route | null;
  return !!r && typeof r.tab === 'string' && typeof r.stage === 'string' && typeof r.index === 'number';
}

function App() {
  const [route, setRoute] = useState<Route>(HOME);
  const [content, setContent] = useState<Content | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [reviewUnlocked, setReviewUnlocked] = useState(false);
  const [archiveUnlocked, setArchiveUnlocked] = useState(false);
  const [focusTrend, setFocusTrend] = useState<Trend | null>(null);

  /* ── 내비게이션 ── */
  const routeRef = useRef<Route>(HOME);
  const navigate = useCallback((target: Route, mode: 'push' | 'replace' = 'push') => {
    const current = routeRef.current.depth ?? 0;
    const next: Route = { ...target, depth: target.depth ?? (mode === 'push' ? current + 1 : current) };
    routeRef.current = next;
    try {
      if (mode === 'push') window.history.pushState(next, '');
      else window.history.replaceState(next, '');
    } catch {
      // history를 못 쓰는 환경이어도 화면 전환은 돼요
    }
    setRoute(next);
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    try {
      window.history.replaceState(HOME, '');
    } catch {
      // noop
    }
    const onPop = (event: PopStateEvent) => {
      const next = isRoute(event.state) ? event.state : HOME;
      routeRef.current = next;
      setRoute(next);
      window.scrollTo(0, 0);
    };
    window.addEventListener('popstate', onPop);

    // 토스 내비게이션 바 뒤로가기: 구독하면 기본 동작이 막히므로 직접 처리해요.
    // 첫 화면(depth 0)이면 미니앱을 닫고, 아니면 이전 화면으로 돌아가요.
    let unsubscribe: (() => void) | undefined;
    try {
      unsubscribe = graniteEvent.addEventListener('backEvent', {
        onEvent: () => {
          if ((routeRef.current.depth ?? 0) <= 0) {
            closeView().catch(() => {});
            return;
          }
          window.history.back();
        },
        onError: () => {},
      });
    } catch {
      // 토스 앱이 아닌 환경(브라우저)에서는 브라우저 기본 뒤로가기를 써요
    }
    return () => {
      window.removeEventListener('popstate', onPop);
      unsubscribe?.();
    };
  }, []);

  /* ── 데이터 ── */
  useEffect(() => {
    let alive = true;
    loadContent().then((loaded) => {
      if (alive) setContent(loaded);
    });
    return () => {
      alive = false;
    };
  }, []);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    const loaded = await loadContent({ force: true });
    setContent(loaded);
    setRefreshing(false);
  }, []);

  const quizWeek = content?.quizWeek ?? '';
  const quizPool = useMemo(
    () => (content ? buildQuizPool(content.quizByWeek, sortWeeksDesc(Object.keys(content.quizByWeek))) : []),
    [content],
  );
  // 문제 풀이 최근 여러 주차에 걸쳐 있어서, 관련 트렌드도 최근 3개 주차에서 찾아요
  const quizTrends = useMemo(
    () => (content ? content.weeks.slice(0, 3).flatMap((w) => content.trendsByWeek[w] ?? []) : []),
    [content],
  );
  // 결과·공유 키워드는 이번 주 트렌드(시트 순서 그대로)에서 골라요
  const latestTrends = content?.trendsByWeek[content.currentWeek] ?? [];

  // 문제 세트가 바뀌면(새로고침으로 주차 변경 등) 진행 중이던 답을 초기화해요
  const quizSignature = quizPool.map((q) => `${q.week}#${q.no}#${q.answer}`).join('|');
  const prevSignature = useRef('');
  /** 이번에 풀 문제 세트(풀에서 뽑아 섞은 것)와, 이미 나온 문제 번호 */
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const seenNos = useRef(new Set<string>());
  const poolRef = useRef(quizPool);
  poolRef.current = quizPool;
  useEffect(() => {
    if (prevSignature.current === quizSignature) return;
    if (prevSignature.current) {
      setAnswers([]);
      setReviewUnlocked(false);
      setRoute((r) => ({ ...r, stage: 'intro', index: 0 }));
    }
    prevSignature.current = quizSignature;
    seenNos.current = new Set();
    setQuestions(pickQuizSet(poolRef.current, seenNos.current));
  }, [quizSignature]);

  /* ── 테스트 흐름 ── */
  const advanceTimer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(advanceTimer.current), []);

  const handleStart = useCallback(() => {
    setAnswers([]);
    setReviewUnlocked(false);
    navigate({ tab: 'quiz', stage: 'question', index: 0 });
  }, [navigate]);

  const handleAnswer = useCallback(
    (index: number, choice: number) => {
      setAnswers((prev) => {
        const next = [...prev];
        next[index] = choice;
        return next;
      });
      setReviewUnlocked(false);
      // 선택 표시가 보이도록 아주 잠깐 뒤에 넘어가요
      clearTimeout(advanceTimer.current);
      advanceTimer.current = setTimeout(() => {
        const isLast = index >= questions.length - 1;
        navigate(isLast ? { tab: 'quiz', stage: 'result', index } : { tab: 'quiz', stage: 'question', index: index + 1 });
      }, 160);
    },
    [navigate, questions.length],
  );

  const handleBack = useCallback(() => {
    clearTimeout(advanceTimer.current);
    // 앞으로 가는 이동은 모두 pushState라서, '이전'은 브라우저 뒤로가기와 같게 동작시켜요
    if (isRoute(window.history.state) && window.history.length > 1 && route.stage !== 'intro') {
      window.history.back();
      return;
    }
    navigate({ ...HOME, depth: 0 }, 'replace');
  }, [navigate, route.stage]);

  const handleRestart = useCallback(() => {
    setAnswers([]);
    setReviewUnlocked(false);
    // 다시 풀 때는 아직 안 나온 문제 위주로 새 세트를 뽑아요
    setQuestions(pickQuizSet(poolRef.current, seenNos.current));
    navigate({ ...HOME, depth: 0 }, 'replace');
  }, [navigate]);

  const handleUnlockReview = useCallback(() => {
    setReviewUnlocked(true);
    navigate({ tab: 'quiz', stage: 'review', index: 0 });
  }, [navigate]);

  const handleOpenReview = useCallback(() => navigate({ tab: 'quiz', stage: 'review', index: 0 }), [navigate]);

  /* ── 탭 이동 ── */
  const handleTabChange = useCallback(
    (tab: TabId) => {
      setFocusTrend(null);
      navigate({ ...route, tab }, 'replace');
    },
    [navigate, route],
  );

  const handleOpenTrend = useCallback(
    (trend: Trend | null) => {
      setFocusTrend(trend);
      navigate({ ...route, tab: 'trends' });
    },
    [navigate, route],
  );

  const handleGoAlarm = useCallback(() => navigate({ ...route, tab: 'alarm' }), [navigate, route]);
  const handleUnlockArchive = useCallback(() => setArchiveUnlocked(true), []);

  return (
    <>
      {route.tab === 'quiz' && (
        <QuizTab
          loading={!content}
          week={quizWeek}
          questions={questions}
          trends={quizTrends}
          latestTrends={latestTrends}
          stage={route.stage}
          index={route.index}
          answers={answers}
          reviewUnlocked={reviewUnlocked}
          onStart={handleStart}
          onAnswer={handleAnswer}
          onBack={handleBack}
          onRestart={handleRestart}
          onUnlockReview={handleUnlockReview}
          onOpenReview={handleOpenReview}
          onOpenTrend={handleOpenTrend}
          onGoAlarm={handleGoAlarm}
        />
      )}
      {route.tab === 'trends' && (
        <TrendsTab
          content={content}
          refreshing={refreshing}
          onRefresh={handleRefresh}
          focus={focusTrend}
          archiveUnlocked={archiveUnlocked}
          onUnlockArchive={handleUnlockArchive}
        />
      )}
      {route.tab === 'alarm' && NOTIFICATION_ENABLED && <AlarmTab />}

      <TabBar current={route.tab} onChange={handleTabChange} />
    </>
  );
}

export default App;
