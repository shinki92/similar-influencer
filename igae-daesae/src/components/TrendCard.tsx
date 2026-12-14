import { Badge, Button, useToast } from '@toss/tds-mobile';
import { copyText, openExternalLink } from '../lib/platform';
import { trendCardId } from '../lib/trendId';
import type { Trend } from '../lib/types';

type BadgeColor = 'blue' | 'teal' | 'green' | 'red' | 'yellow' | 'elephant';

/** 구분 태그 색. 색만으로 구분하지 않도록 텍스트(유행어/챌린지/밈)를 항상 함께 보여줘요. */
const KIND_COLOR: Record<string, BadgeColor> = { 유행어: 'blue', 챌린지: 'green', 밈: 'yellow' };

export function TrendCard({ trend, focused = false }: { trend: Trend; focused?: boolean }) {
  const { openToast } = useToast();

  const handleCopy = async () => {
    const ok = await copyText(trend.example);
    openToast(ok ? '카톡에 붙여넣기 좋게 복사했어요' : '복사하지 못했어요. 예문을 길게 눌러 복사해 주세요');
  };

  const handleOpen = async () => {
    const result = await openExternalLink(trend.link);
    if (result === 'copied') openToast('링크를 열 수 없어 주소를 복사했어요');
    if (result === 'failed') openToast('링크를 열지 못했어요. 잠시 후 다시 시도해 주세요');
  };

  return (
    <article id={trendCardId(trend)} className={`card trend-card${focused ? ' focused' : ''}`}>
      <Badge size="small" variant="weak" color={KIND_COLOR[trend.kind] ?? 'elephant'}>
        {trend.kind}
      </Badge>
      <h3 className="trend-keyword">{trend.keyword}</h3>
      <p className="trend-meaning">{trend.meaning}</p>

      {trend.example && (
        <p className="bubble">
          <span className="bubble-label">카톡 예문</span>
          {trend.example}
        </p>
      )}

      {(trend.example || trend.link) && (
        <div className="trend-actions">
          {trend.example ? (
            <Button size="medium" variant="weak" onClick={handleCopy} aria-label={`${trend.keyword} 카톡 예문 복사`}>
              예문 복사
            </Button>
          ) : (
            <span />
          )}
          {trend.link && (
            <button type="button" className="text-btn" onClick={handleOpen} aria-label={`${trend.keyword} 원본 보기 (외부 브라우저)`}>
              원본 보기 ›
            </button>
          )}
        </div>
      )}
    </article>
  );
}
