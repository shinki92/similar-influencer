import { Button, ProgressBar, useToast } from '@toss/tds-mobile';
import { useCallback, useMemo, useState } from 'react';
import { SkeletonCards } from '../components/SkeletonCards';
import { copyText, shareText } from '../lib/platform';
import { saveResultImage } from '../lib/resultImage';
import { ogImageForAge } from '../config/share';
import { buildShareText, findRelatedTrend, gradeQuiz, pickWeekKeywords } from '../lib/quiz';
import { formatWeekLabel } from '../lib/sheet';
import type { QuizQuestion, Trend } from '../lib/types';
import { NOTIFICATION_ENABLED } from '../config/notification';
import { useRewardGate } from '../lib/useRewardGate';

export type QuizStage = 'intro' | 'question' | 'result' | 'review';

interface Props {
  loading: boolean;
  week: string;
  questions: QuizQuestion[];
  /** 테스트와 같은 주차의 트렌드 카드 */
  trends: Trend[];
  /** 이번 주 트렌드(시트 순서). 결과·공유 키워드용 */
  latestTrends: Trend[];
  stage: QuizStage;
  index: number;
  answers: (number | null)[];
  reviewUnlocked: boolean;
  onStart: () => void;
  onAnswer: (index: number, choice: number) => void;
  onBack: () => void;
  onRestart: () => void;
  onUnlockReview: () => void;
  onOpenReview: () => void;
  onOpenTrend: (trend: Trend | null) => void;
  onGoAlarm: () => void;
}

export function QuizTab(props: Props) {
  const { loading, questions, stage, answers } = props;

  if (loading) {
    return (
      <main className="screen">
        <header className="screen-head">
          <p className="eyebrow">젊으니테스트</p>
          <h1 className="title">이번 주 밈력 테스트</h1>
        </header>
        <SkeletonCards count={2} />
      </main>
    );
  }

  const finished = questions.length > 0 && questions.every((_, i) => answers[i] != null);

  if (stage === 'question' && questions[props.index]) return <Question {...props} />;
  if (stage === 'result' && finished) return <Result {...props} />;
  if (stage === 'review' && finished && props.reviewUnlocked) return <Review {...props} />;
  return <Intro {...props} />;
}

/* ───────── 1. 인트로 ───────── */
function Intro({ week, questions, onStart, onOpenTrend }: Props) {
  const empty = questions.length === 0;
  return (
    <main className="screen">
      <header className="screen-head">
        <p className="eyebrow">젊으니테스트</p>
        <h1 className="title">요즘 말, 어디까지 알아요?</h1>
      </header>

      <section className="intro-card" aria-labelledby="intro-title">
        <p className="hint">{formatWeekLabel(week)}</p>
        <h2 id="intro-title" className="title-sm mt-8">
          이번 주 밈력 테스트
        </h2>
        <ul className="intro-meta" aria-label="테스트 정보">
          <li>{empty ? 5 : questions.length}문항</li>
          <li>30초</li>
          <li>로그인 없이</li>
        </ul>
        <Button display="block" size="xlarge" onClick={onStart} disabled={empty}>
          테스트 시작
        </Button>
        {empty && <p className="hint mt-12">이번 주 문제를 준비하고 있어요. 트렌드 카드를 먼저 볼 수 있어요.</p>}
      </section>

      <section className="card mt-12">
        <h2 className="title-sm" style={{ fontSize: 17 }}>
          다 풀면 '트렌드 나이'를 알려드려요
        </h2>
        <p className="desc">틀린 문제는 정답과 유래 해설까지 확인할 수 있어요.</p>
        <button type="button" className="link-btn" onClick={() => onOpenTrend(null)}>
          이번 주 트렌드 먼저 보기 ›
        </button>
      </section>
    </main>
  );
}

/* ───────── 2. 문제 ───────── */
function Question({ questions, index, answers, onAnswer }: Props) {
  const q = questions[index];
  const total = questions.length;
  return (
    <main className="screen">
      <div className="quiz-top">
        <span className="quiz-count" aria-label={`${total}문제 중 ${index + 1}번째`}>
          {index + 1}/{total}
        </span>
      </div>
      <ProgressBar progress={(index + 1) / total} size="normal" animate aria-hidden="true" />

      <h1 className="quiz-question">{q.question}</h1>

      <div className="stack" role="group" aria-label="보기">
        {q.options.map((option, i) => (
          <button
            key={i}
            type="button"
            className="option"
            aria-pressed={answers[index] === i + 1}
            onClick={() => onAnswer(index, i + 1)}
          >
            <span className="option-no" aria-hidden="true">
              {i + 1}
            </span>
            <span>{option}</span>
          </button>
        ))}
      </div>
      <p className="hint mt-16">보기를 고르면 바로 다음 문제로 넘어가요. 위쪽 뒤로가기로 이전 문제를 고칠 수 있어요.</p>
    </main>
  );
}

/* ───────── 3. 결과 ───────── */
const REVIEW_GATE_LABELS = {
  unavailable: '광고 없이 해설을 열어드렸어요',
  dismissed: '광고를 끝까지 보면 해설이 열려요',
};

function Result({ questions, answers, latestTrends, reviewUnlocked, onRestart, onUnlockReview, onOpenReview }: Props) {
  const { openToast } = useToast();
  const result = useMemo(() => gradeQuiz(questions, answers), [questions, answers]);
  const keywords = useMemo(() => pickWeekKeywords(latestTrends), [latestTrends]);
  const wrong = useMemo(() => questions.filter((q, i) => answers[i] !== q.answer), [questions, answers]);
  const text = useMemo(() => buildShareText(result, keywords), [result, keywords]);

  const unlock = useCallback(() => onUnlockReview(), [onUnlockReview]);
  const gate = useRewardGate(unlock, REVIEW_GATE_LABELS);

  const handleCopy = async () => {
    openToast((await copyText(text)) ? '복사했어요' : '복사하지 못했어요. 잠시 후 다시 시도해 주세요');
  };

  const handleShare = async () => {
    const shared = await shareText(text, ogImageForAge(result.trendAge));
    if (shared === 'copied') openToast('공유할 수 없는 환경이라 결과를 복사했어요');
    if (shared === 'failed') openToast('공유하지 못했어요. 잠시 후 다시 시도해 주세요');
  };

  const [saving, setSaving] = useState(false);
  const handleSaveImage = async () => {
    if (saving) return;
    setSaving(true);
    const saved = await saveResultImage(result, keywords);
    setSaving(false);
    if (saved === 'saved') openToast('결과 이미지를 저장했어요. 스토리나 카톡에 올려 보세요');
    if (saved === 'downloaded') openToast('결과 이미지를 내려받았어요');
    if (saved === 'failed') openToast('이미지를 저장하지 못했어요. 잠시 후 다시 시도해 주세요');
  };

  return (
    <main className="screen">
      <header className="screen-head">
        <p className="eyebrow">이번 주 밈력 테스트 결과</p>
        <h1 className="title">내 트렌드 나이는</h1>
      </header>

      <section className="result-card" aria-label="테스트 결과">
        <p className="result-label">트렌드 나이</p>
        <p className="result-age">{result.trendAge}대</p>
        <p className="result-score">
          {result.total}문제 중 {result.score}개 정답 🔥
        </p>
        <p className="result-comment">{result.comment}</p>
        {keywords.length > 0 && (
          <div className="result-keywords">
            <span>이번 주 키워드</span>
            {keywords.map((k) => (
              <span key={k} className="keyword-chip">
                {k}
              </span>
            ))}
          </div>
        )}
      </section>

      {/* 틀린 문제 미리보기: 질문은 보이고 정답만 가려서, 해설을 열어 볼 이유를 만들어요 */}
      <section className="wrong-card mt-16" aria-label="틀린 문제">
        <p className="wrong-title">
          {wrong.length > 0 ? `❌ 틀린 문제 ${wrong.length}개` : '🎉 5문제 다 맞혔어요'}
        </p>
        {wrong.length > 0 ? (
          <ul className="wrong-list">
            {wrong.slice(0, 3).map((q) => (
              <li key={`${q.week}#${q.no}`}>
                <p className="wrong-q">Q. {q.question}</p>
                <p className="wrong-a">
                  정답:{' '}
                  {reviewUnlocked ? (
                    q.options[q.answer - 1]
                  ) : (
                    <span className="blurred" aria-label="가려진 정답">
                      {'정답이 여기 있어요'.slice(0, Math.max(4, Math.min(9, q.options[q.answer - 1].length)))}
                    </span>
                  )}
                </p>
              </li>
            ))}
            {wrong.length > 3 && <li className="hint">외 {wrong.length - 3}문제</li>}
          </ul>
        ) : (
          <p className="desc">각 유행어가 어디서 나왔는지 유래까지 알아 두면 단톡방에서 써먹기 좋아요.</p>
        )}
        <div className="mt-12">
          {reviewUnlocked ? (
            <Button display="block" size="large" onClick={onOpenReview}>
              {wrong.length > 0 ? '틀린 문제 해설 보기' : '유래·해설 보기'}
            </Button>
          ) : (
            <>
              <Button display="block" size="large" loading={gate.pending} onClick={gate.request}>
                {wrong.length > 0 ? `틀린 ${wrong.length}문제 정답 확인하기` : '유래·해설 보기'}
              </Button>
              {!gate.adFree && (
                <p className="hint mt-8" style={{ textAlign: 'center' }}>
                  짧은 광고 1편을 보면 바로 열려요
                </p>
              )}
            </>
          )}
        </div>
      </section>

      <div className="btn-pair mt-16">
        <Button display="block" size="large" variant="weak" onClick={handleCopy}>
          결과 복사하기
        </Button>
        <Button display="block" size="large" variant="weak" onClick={handleShare}>
          공유하기
        </Button>
      </div>
      <div className="mt-8">
        <Button display="block" size="large" variant="weak" loading={saving} onClick={handleSaveImage}>
          결과 이미지 저장
        </Button>
      </div>

      <div style={{ textAlign: 'center' }}>
        <button type="button" className="text-btn mt-8" onClick={onRestart}>
          다시 풀기
        </button>
      </div>
    </main>
  );
}

/* ───────── 4. 오답 해설 ───────── */
function Review({ questions, answers, trends, onOpenTrend, onGoAlarm }: Props) {
  return (
    <main className="screen">
      <header style={{ paddingBottom: 16 }}>
        <h1 className="title">오답·해설</h1>
        <p className="desc">틀린 문제만 봐도 이번 주 대화는 따라갈 수 있어요.</p>
      </header>

      {questions.map((q, i) => {
        const mine = answers[i];
        const correct = mine === q.answer;
        const related = findRelatedTrend(q, trends);
        return (
          <article key={`${q.week}#${q.no}`} className="card" aria-label={`${i + 1}번 문제 ${correct ? '정답' : '오답'}`}>
            <span className={`mark ${correct ? 'ok' : 'no'}`}>
              <span aria-hidden="true">{correct ? 'O' : 'X'}</span>
              {i + 1}번 · {correct ? '정답' : '오답'}
            </span>
            <h2 className="review-q">{q.question}</h2>
            <p className="review-answer">
              정답 <b>{q.options[q.answer - 1]}</b>
            </p>
            {!correct && mine != null && <p className="review-answer">내가 고른 답 {q.options[mine - 1]}</p>}
            {q.explanation && <p className="review-exp">{q.explanation}</p>}
            {related && (
              <button type="button" className="link-btn" onClick={() => onOpenTrend(related)}>
                '{related.keyword}' 트렌드 카드 보기 ›
              </button>
            )}
          </article>
        );
      })}

      {NOTIFICATION_ENABLED && (
        <div className="mt-24">
          <Button display="block" size="xlarge" onClick={onGoAlarm}>
            다음 주 테스트 알림 받기
          </Button>
        </div>
      )}
    </main>
  );
}
