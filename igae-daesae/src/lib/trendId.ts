import type { Trend } from './types';

/** 트렌드 카드의 DOM id (해설 화면에서 해당 카드로 스크롤할 때 사용) */
export function trendCardId(trend: Pick<Trend, 'week' | 'keyword'>): string {
  return `trend-${trend.week}-${trend.keyword}`.replace(/\s+/g, '_');
}
