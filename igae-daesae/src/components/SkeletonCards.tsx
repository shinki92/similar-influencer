import { Skeleton } from '@toss/tds-mobile';

/** 로딩 중에 보여주는 스켈레톤 카드 (스피너 대신) */
export function SkeletonCards({ count = 3 }: { count?: number }) {
  return (
    <div className="stack" role="status" aria-label="불러오는 중이에요">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="skeleton-card">
          <Skeleton custom={['title', 'subtitle', 'list']} repeatLastItemCount={1} />
        </div>
      ))}
    </div>
  );
}
