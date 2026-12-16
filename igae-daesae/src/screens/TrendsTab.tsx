import { Button } from '@toss/tds-mobile';
import { useCallback, useEffect, useState } from 'react';
import { BannerAd } from '../components/BannerAd';
import { SkeletonCards } from '../components/SkeletonCards';
import { TrendCard } from '../components/TrendCard';
import { formatWeekLabel } from '../lib/sheet';
import { trendCardId } from '../lib/trendId';
import type { Content, Trend } from '../lib/types';
import { useRewardGate } from '../lib/useRewardGate';

interface Props {
  content: Content | null;
  refreshing: boolean;
  onRefresh: () => void;
  /** 해설 화면에서 넘어올 때 강조할 카드 */
  focus: Trend | null;
  archiveUnlocked: boolean;
  onUnlockArchive: () => void;
}

/** 아카이브에서 보여줄 지난 주차 수 (스크롤이 너무 길어지지 않게) */
const ARCHIVE_WEEKS = 4;

const ARCHIVE_GATE_LABELS = {
  unavailable: '광고 없이 지난주 트렌드를 열어드렸어요',
  dismissed: '광고를 끝까지 보면 지난주 트렌드가 열려요',
};

export function TrendsTab({ content, refreshing, onRefresh, focus, archiveUnlocked, onUnlockArchive }: Props) {
  const [archiveOpen, setArchiveOpen] = useState(false);

  const unlockAndOpen = useCallback(() => {
    onUnlockArchive();
    setArchiveOpen(true);
  }, [onUnlockArchive]);
  const gate = useRewardGate(unlockAndOpen, ARCHIVE_GATE_LABELS);

  const focusId = focus ? trendCardId(focus) : null;
  useEffect(() => {
    if (!focusId || !content) return;
    const timer = setTimeout(() => {
      document.getElementById(focusId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
    return () => clearTimeout(timer);
  }, [focusId, content]);

  const week = content?.currentWeek ?? '';
  const trends = content ? (content.trendsByWeek[week] ?? []) : [];
  const archiveWeeks = content ? content.weeks.slice(1, 1 + ARCHIVE_WEEKS) : [];
  const hasArchive = archiveWeeks.length > 0;
  // 지난주 데이터가 없을 때는 광고 없이 바로 펼쳐서 빈 상태만 보여줘요
  const needsAd = hasArchive && !archiveUnlocked;

  const handleArchiveToggle = () => {
    if (archiveOpen) setArchiveOpen(false);
    else if (needsAd) gate.request();
    else setArchiveOpen(true);
  };

  return (
    <main className="screen">
      <header className="screen-head">
        <div className="row-between">
          <div>
            <p className="eyebrow">{content ? formatWeekLabel(week) : '이번 주'}</p>
            <h1 className="title">이번 주 트렌드</h1>
          </div>
          <Button size="small" variant="weak" color="dark" loading={refreshing} onClick={onRefresh} aria-label="트렌드 새로고침">
            새로고침
          </Button>
        </div>
        <p className="desc">월·목 업데이트 · 뜻과 카톡 예문을 바로 써먹어요.</p>
        {content && content.source !== 'sheet' && <p className="hint mt-8">지난 업데이트 기준으로 보여드려요.</p>}
      </header>

      {!content ? (
        <SkeletonCards count={3} />
      ) : trends.length === 0 ? (
        <section className="card">
          <h2 className="title-sm">이번 주 카드를 준비하고 있어요</h2>
          <p className="desc">월요일·목요일에 새 트렌드가 올라와요. 잠시 후 새로고침해 주세요.</p>
        </section>
      ) : (
        <section aria-label="이번 주 트렌드 카드">
          {trends.map((trend) => (
            <TrendCard key={trendCardId(trend)} trend={trend} focused={focusId === trendCardId(trend)} />
          ))}
        </section>
      )}

      {content && (
        <section aria-label="지난주 트렌드">
          <button
            type="button"
            className="archive-toggle"
            aria-expanded={archiveOpen}
            aria-controls="archive-panel"
            disabled={gate.pending}
            onClick={handleArchiveToggle}
          >
            <span>
              지난주 트렌드
              <small>{archiveOpen ? '접기' : needsAd && !gate.adFree ? '광고 보고 펼쳐보기' : '펼쳐보기'}</small>
            </span>
            <span aria-hidden="true">{archiveOpen ? '⌃' : '⌄'}</span>
          </button>

          {archiveOpen && (
            <div id="archive-panel">
              {!hasArchive ? (
                <p className="hint mt-12" style={{ padding: '0 4px' }}>
                  아직 지난주 트렌드가 없어요. 다음 업데이트부터 여기에 쌓여요.
                </p>
              ) : (
                archiveWeeks.map((w) => (
                  <div key={w}>
                    <h2 className="archive-week">{formatWeekLabel(w)}</h2>
                    {(content.trendsByWeek[w] ?? []).map((trend) => (
                      <TrendCard key={trendCardId(trend)} trend={trend} />
                    ))}
                  </div>
                ))
              )}
            </div>
          )}
        </section>
      )}

      {/* 배너는 리스트 맨 아래 일반 흐름에만 둬요(카드·버튼을 덮지 않음) */}
      {content && <BannerAd />}
    </main>
  );
}
