import { useCallback, useEffect, useState } from "react";
import { BannerAd } from "../components/BannerAd";
import { CrossCharts, TotalBars } from "../components/Charts";
import { CommentList } from "../components/Comments";
import { DemoBadge, ErrorCard, Skeleton, Tag } from "../components/ui";
import { formatKoreanDate } from "../lib/date";
import { getVotedOption } from "../lib/local";
import { store } from "../lib/store";
import { percents, topOption } from "../lib/tally";
import type { Comment, Tally, Topic } from "../lib/types";

type Item = { topic: Topic; tally: Tally | null };

export function HistoryTab({ goToday }: { goToday: () => void }) {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [open, setOpen] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const topics = await store.listClosedTopics();
      const tallies = await Promise.all(topics.map((t) => store.getTally(t).catch(() => null)));
      setItems(topics.map((t, i) => ({ topic: t, tally: tallies[i] })));
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) return <Skeleton />;
  if (error) return <ErrorCard message="지난 다수결을 불러오지 못했어요." onRetry={load} />;

  return (
    <div className="stack">
      <p className="muted small history-note">
        매일 아침 새 안건이 올라와요 <DemoBadge show={store.isDemo} />
      </p>
      {items.length === 0 ? (
        <div className="card center">
          <p>아직 지난 다수결이 없어요. 오늘의 안건부터 참여해 보세요.</p>
          <button className="btn btn--primary" onClick={goToday}>
            오늘의 안건 가기
          </button>
        </div>
      ) : (
        items.map(({ topic, tally }) => {
          const top = tally && tally.n > 0 ? topOption(tally.total) : null;
          const pct = tally ? percents(tally.total) : [];
          const isOpen = open === topic.id;
          return (
            <div key={topic.id} className="card history-item">
              <button className="history-item__head" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : topic.id)}>
                <div className="topic-head">
                  <span className="muted small">{formatKoreanDate(topic.courtDate, false)}</span>
                  <Tag>{topic.category}</Tag>
                  <span className="topic-head__count small">{tally ? `${tally.n.toLocaleString("ko-KR")}명` : ""}</span>
                </div>
                <p className="history-item__q">{topic.question}</p>
                <p className="history-item__top">
                  {top == null ? (
                    <span className="muted">아직 투표 없음</span>
                  ) : (
                    <>
                      1위 <b>{topic.options[top]}</b> {pct[top]}%
                    </>
                  )}
                  <span className="chev" aria-hidden>
                    {isOpen ? "▲" : "▼"}
                  </span>
                </p>
              </button>
              {isOpen && tally && <HistoryDetail topic={topic} tally={tally} />}
            </div>
          );
        })
      )}
      {items.length > 0 && <BannerAd />}
    </div>
  );
}

function HistoryDetail({ topic, tally }: { topic: Topic; tally: Tally }) {
  const [comments, setComments] = useState<Comment[]>([]);
  const reload = useCallback(() => {
    store.listComments(topic.id).then(setComments).catch(() => setComments([]));
  }, [topic.id]);
  useEffect(reload, [reload]);
  const mine = getVotedOption(topic.id);
  return (
    <div className="history-detail">
      {topic.verdictNote && <p className="verdict-note">한 줄 결론 · {topic.verdictNote}</p>}
      <TotalBars tally={tally} options={topic.options} mine={mine != null && mine >= 0 ? mine : null} />
      <div className="nested">
        <CrossCharts tally={tally} options={topic.options} />
      </div>
      <h4 className="card__title" style={{ marginTop: 16 }}>
        베스트 한 줄 발언
      </h4>
      <CommentList comments={comments} options={topic.options} limit={3} onChanged={reload} />
    </div>
  );
}
