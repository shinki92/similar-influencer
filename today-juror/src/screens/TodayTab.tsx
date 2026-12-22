import { useCallback, useEffect, useState } from "react";
import { BannerAd } from "../components/BannerAd";
import { CrossCharts, TotalBars } from "../components/Charts";
import { CommentList, CommentWriter } from "../components/Comments";
import { ProfileSheet } from "../components/ProfileSheet";
import { CountUp, DemoBadge, ErrorCard, Skeleton, Tag, useToast } from "../components/ui";
import { COMMENT_WRITE_REQUIRES_AD, REWARDED_ENABLED } from "../config/ads";
import { formatKoreanDate } from "../lib/date";
import { getMyComment, getProfile, isUnlocked, saveProfile, setUnlocked } from "../lib/local";
import { copyText, getShareLink, shareText, watchRewardedAd } from "../lib/sdk";
import { store } from "../lib/store";
import { percents, SMALL_SAMPLE, sum, topOption } from "../lib/tally";
import { AGE_LABEL, GENDER_LABEL, type Comment, type EditorOpinion, type Profile, type Tally, type Topic } from "../lib/types";

/**
 * 공유 문구: 질문 + 미니앱 링크만. 내 선택·다수/소수·비율 등 결과는 일절 넣지 않는다.
 */
export function buildShareText(topic: Topic, link: string | null): string {
  return [
    `[1분 토론] ${topic.question}`,
    link ? `너는? 1분이면 돼 👉 ${link}` : `너는? 토스에서 '1분 토론' 검색`,
  ].join("\n");
}

export function TodayTab() {
  const toast = useToast();
  const [topic, setTopic] = useState<Topic | null>(null);
  const [tally, setTally] = useState<Tally | null>(null);
  const [tallyError, setTallyError] = useState(false);
  const [myOption, setMyOption] = useState<number | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [editorOps, setEditorOps] = useState<EditorOpinion[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [pendingOption, setPendingOption] = useState<number | null>(null);
  const [voting, setVoting] = useState(false);
  const [unlocked, setUnlockedState] = useState(false);
  const [adBusy, setAdBusy] = useState(false);
  const [myCommentBody, setMyCommentBody] = useState<string | null>(null);

  const refreshTally = useCallback(async (t: Topic) => {
    try {
      setTally(await store.getTally(t));
      setTallyError(false);
    } catch {
      setTallyError(true);
    }
  }, []);

  const refreshComments = useCallback(async (t: Topic) => {
    void store.getEditorOpinions(t).then(setEditorOps);
    try {
      setComments(await store.listComments(t.id));
    } catch {
      /* 목록 실패는 조용히 */
    }
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const t = await store.getTodayTopic();
      setTopic(t);
      if (t) {
        const mine = await store.getMyVote(t.id).catch(() => null);
        setMyOption(mine);
        setUnlockedState(isUnlocked(t.id));
        setMyCommentBody(getMyComment(t.id));
        await Promise.all([refreshTally(t), mine != null ? refreshComments(t) : Promise.resolve()]);
      }
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [refreshComments, refreshTally]);

  useEffect(() => {
    void load();
  }, [load]);

  // 결과 화면에서 60초마다 조용히 갱신
  useEffect(() => {
    if (!topic || myOption == null) return;
    const id = window.setInterval(() => void refreshTally(topic), 60000);
    return () => window.clearInterval(id);
  }, [topic, myOption, refreshTally]);

  const doVote = async (option: number, profile: Profile) => {
    if (!topic || voting) return;
    setVoting(true);
    try {
      const r = await store.submitVote({ topicId: topic.id, optionIndex: option, ageGroup: profile.ageGroup, gender: profile.gender });
      if (r === "already") toast("이미 투표했어요");
      if (r === "queued") toast("연결이 불안정해요. 투표는 저장해 두고 다시 보낼게요");
      setMyOption(option);
      await Promise.all([refreshTally(topic), refreshComments(topic)]);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      toast("투표를 저장하지 못했어요. 다시 시도해 주세요");
    } finally {
      setVoting(false);
    }
  };

  const onPick = (option: number) => {
    const profile = getProfile();
    if (!profile) {
      setPendingOption(option);
      return;
    }
    void doVote(option, profile);
  };

  const onProfileDone = (p: Profile) => {
    saveProfile(p);
    const opt = pendingOption;
    setPendingOption(null);
    if (opt != null) void doVote(opt, p);
  };

  const onUnlock = async () => {
    if (!topic || adBusy) return;
    if (!REWARDED_ENABLED) {
      setUnlocked(topic.id);
      setUnlockedState(true);
      return;
    }
    setAdBusy(true);
    const r = await watchRewardedAd();
    setAdBusy(false);
    if (r === "dismissed") {
      toast("광고를 끝까지 보면 열려요");
      return;
    }
    if (r === "fallback") toast("지금은 광고 없이 열어드릴게요");
    setUnlocked(topic.id);
    setUnlockedState(true);
  };

  const onCopy = async () => {
    if (!topic || !tally) return;
    const ok = await copyText(buildShareText(topic, await getShareLink()));
    toast(ok ? "복사했어요" : "복사하지 못했어요");
  };

  const onShare = async () => {
    if (!topic || !tally) return;
    const r = await shareText(buildShareText(topic, await getShareLink()));
    if (r === "copied") toast("복사했어요");
    if (r === "failed") toast("공유하지 못했어요");
  };

  if (loading) return <Skeleton />;
  if (loadError) return <ErrorCard message="오늘의 안건을 불러오지 못했어요." onRetry={load} />;
  if (!topic)
    return (
      <div className="card center">
        <p>오늘의 안건을 준비하고 있어요.</p>
        <p className="muted small">매일 아침 새 안건이 올라와요.</p>
      </div>
    );

  const n = tally?.n ?? 0;
  const header = (
    <div className="topic-head">
      <span className="muted small">{formatKoreanDate(topic.courtDate)}</span>
      <Tag>{topic.category}</Tag>
      {topic.isRecentFallback && <Tag>최근 안건</Tag>}
      <span className="topic-head__count small">
        {n < SMALL_SAMPLE && myOption == null ? (
          <>
            <b className="first-chip">첫 발언자</b> 지금 {n}명 참여
          </>
        ) : (
          <>
            지금 <CountUp value={n} />명 참여
          </>
        )}
      </span>
      <DemoBadge show={store.isDemo} />
    </div>
  );

  /* ───── 투표 전 ───── */
  if (myOption == null) {
    return (
      <div className="stack">
        <div className="card">
          {header}
          <h1 className="question">{topic.question}</h1>
          {topic.context && <p className="context">{topic.context}</p>}
          <div className="options" role="group" aria-label="선택지">
            {topic.options.map((o, i) => (
              <button key={i} className="option" disabled={voting} onClick={() => onPick(i)}>
                <span className="option__dot" style={{ background: `var(--opt${i})` }} aria-hidden />
                {o}
              </button>
            ))}
          </div>
          <p className="muted small center" style={{ marginTop: 12 }}>
            누르면 바로 한 표 · 결과는 투표 후에 공개
          </p>
        </div>
        <ProfileSheet open={pendingOption != null} onDone={onProfileDone} />
      </div>
    );
  }

  /* ───── 판결 화면 ───── */
  const pct = tally ? percents(tally.total) : [];
  const hasMine = myOption >= 0;
  const majority = tally && hasMine ? (pct[myOption] ?? 0) >= Math.max(...pct.map((p) => p ?? 0)) : null;
  const profile = getProfile();
  const canWrite = !COMMENT_WRITE_REQUIRES_AD || unlocked;

  return (
    <div className="stack">
      <div className="card">
        {header}
        <h2 className="question question--sm">{topic.question}</h2>
        {hasMine && (
          <p className="verdict-line">
            내 선택 <b>{topic.options[myOption]}</b>
            {majority != null && n > 0 && <span className={`pill ${majority ? "pill--major" : "pill--minor"}`}>{majority ? "내 말이 맞지? 다수결 승리!" : "나만 그래? 소수 의견이에요"}</span>}
          </p>
        )}
        {tally && !tallyError ? (
          <TotalBars tally={tally} options={topic.options} mine={hasMine ? myOption : null} />
        ) : (
          <ErrorCard message="지금은 비율을 불러오지 못했어요. 투표는 저장됐어요." onRetry={() => void refreshTally(topic)} />
        )}
        <div className="row-btns">
          <button className="btn btn--weak" onClick={onCopy} disabled={!tally}>
            링크 복사
          </button>
          <button className="btn btn--primary" onClick={onShare} disabled={!tally}>
            공유하기
          </button>
        </div>
      </div>

      {tally && !tallyError && <CrossCharts tally={tally} options={topic.options} />}

      {/* 보상형: 내 또래 상세 + 변론 쓰기 */}
      <div className="card">
        <h3 className="card__title">내 또래는 어떻게 골랐을까?</h3>
        {unlocked && tally && profile ? (
          <PeerDetail tally={tally} topic={topic} profile={profile} myOption={hasMine ? myOption : topOption(tally.total)} />
        ) : (
          <>
            <p className="muted small">
              {profile ? `${AGE_LABEL[profile.ageGroup]} ${GENDER_LABEL[profile.gender]}` : "내 또래"}의 정확한 인원·비율과 전체와의 차이를 볼 수 있어요.
            </p>
            <button className="btn btn--primary btn--block" onClick={onUnlock} disabled={adBusy}>
              {adBusy ? "광고 불러오는 중…" : REWARDED_ENABLED ? "광고 보고 내 또래 비율 + 발언 쓰기" : "내 또래 비율 자세히 보기"}
            </button>
          </>
        )}
      </div>

      {editorOps.length > 0 && (
        <div className="card">
          <h3 className="card__title">이런 의견도 있어요</h3>
          <ul className="editor-list">
            {editorOps.map((e, i) => (
              <li key={i} className="editor-item">
                <div className="editor-item__head">
                  <span className="tag">에디터</span>
                  {e.option != null && topic.options[e.option] && <span className="muted small">'{topic.options[e.option]}' 편</span>}
                </div>
                <p className="editor-item__body">{e.body}</p>
              </li>
            ))}
          </ul>
          <p className="muted small">에디터 의견은 토론을 돕기 위한 예시예요. 투표 수에는 들어가지 않아요.</p>
        </div>
      )}

      <div className="card">
        <h3 className="card__title">한 줄 발언</h3>
        {myCommentBody ? (
          <p className="muted small">이 안건에 한 마디를 남겼어요.</p>
        ) : canWrite ? (
          <CommentWriter
            onSubmit={async (body) => {
              const p = getProfile();
              if (!p) throw new Error("no profile");
              const r = await store.submitComment({ topicId: topic.id, body, optionIndex: hasMine ? myOption : null, ageGroup: p.ageGroup, gender: p.gender });
              setMyCommentBody(getMyComment(topic.id));
              await refreshComments(topic);
              return r;
            }}
          />
        ) : (
          <p className="muted small">발언 남기기는 위 광고 버튼으로 열려요. 목록은 누구나 볼 수 있어요.</p>
        )}
        <CommentList comments={comments} options={topic.options} limit={5} onChanged={() => void refreshComments(topic)} />
      </div>

      <BannerAd />
    </div>
  );
}

/** 받침 유무로 을/를 선택 */
function objectParticle(word: string): string {
  const ch = word.trim().slice(-1);
  const code = ch.charCodeAt(0) - 0xac00;
  if (code < 0 || code > 11171) return "을(를)";
  return code % 28 === 0 ? "를" : "을";
}

function PeerDetail({ tally, topic, profile, myOption }: { tally: Tally; topic: Topic; profile: Profile; myOption: number }) {
  const cell = tally.cell[profile.ageGroup][profile.gender];
  const n = sum(cell);
  const cellPct = percents(cell);
  const allPct = percents(tally.total);
  const diff = (cellPct[myOption] ?? 0) - (allPct[myOption] ?? 0);
  const label = `${AGE_LABEL[profile.ageGroup]} ${GENDER_LABEL[profile.gender]}`;
  return (
    <div className="peer">
      <p>
        <b>{label}</b> {n}명 중 <b>{cell[myOption]}명</b>({cellPct[myOption] == null ? "—" : `${cellPct[myOption]}%`})이 '{topic.options[myOption]}'{objectParticle(topic.options[myOption])} 골랐어요.
      </p>
      {n === 0 ? (
        <p className="muted small">아직 내 또래 투표가 없어요.</p>
      ) : (
        <p className="peer__diff">
          내 또래 vs 전체 <b className={diff >= 0 ? "up" : "down"}>{diff >= 0 ? `+${diff}` : diff}%p</b>
          {n < SMALL_SAMPLE && <span className="muted small"> · 표본 적음</span>}
        </p>
      )}
      <ul className="peer__list">
        {topic.options.map((o, i) => (
          <li key={i}>
            <span>{o}</span>
            <span>
              {cell[i]}명 · {cellPct[i] == null ? "—" : `${cellPct[i]}%`} <span className="muted">(전체 {allPct[i] ?? 0}%)</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
