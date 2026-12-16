import type { ReactNode } from 'react';
import { NOTIFICATION_ENABLED } from '../config/notification';

export type TabId = 'quiz' | 'trends' | 'alarm';

const icon = (path: ReactNode) => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {path}
  </svg>
);

const TABS: { id: TabId; label: string; icon: ReactNode }[] = [
  {
    id: 'quiz',
    label: '밈력 테스트',
    icon: icon(
      <>
        <rect x="4" y="3" width="16" height="18" rx="3" />
        <path d="m8.5 12 2.5 2.5 4.5-5" />
      </>,
    ),
  },
  {
    id: 'trends',
    label: '이번 주 트렌드',
    icon: icon(
      <>
        <path d="M3 17l6-6 4 4 8-8" />
        <path d="M15 7h6v6" />
      </>,
    ),
  },
  {
    id: 'alarm',
    label: '주간 알림',
    icon: icon(
      <>
        <path d="M6 9a6 6 0 1 1 12 0c0 6 2.5 7 2.5 7h-17S6 15 6 9" />
        <path d="M10 20a2 2 0 0 0 4 0" />
      </>,
    ),
  },
];

export function TabBar({ current, onChange }: { current: TabId; onChange: (tab: TabId) => void }) {
  return (
    <nav className="tabbar" aria-label="하단 메뉴">
      {TABS.filter((tab) => tab.id !== 'alarm' || NOTIFICATION_ENABLED).map((tab) => (
        <button
          key={tab.id}
          type="button"
          className="tabbar-item"
          aria-current={current === tab.id ? 'page' : undefined}
          onClick={() => onChange(tab.id)}
        >
          {tab.icon}
          <span>{tab.label}</span>
        </button>
      ))}
    </nav>
  );
}
