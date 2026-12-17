import { useEffect, useState } from "react";
import { ToastProvider } from "./components/ui";
import { syncServerTime } from "./lib/date";
import { flushPendingVotes } from "./lib/store";
import { AlarmTab } from "./screens/AlarmTab";
import { HistoryTab } from "./screens/HistoryTab";
import { TodayTab } from "./screens/TodayTab";

type TabKey = "today" | "history" | "alarm";

const TABS: { key: TabKey; label: string; icon: string }[] = [
  { key: "today", label: "오늘의 재판", icon: "⚖️" },
  { key: "history", label: "지난 판결", icon: "📜" },
  { key: "alarm", label: "아침 알림", icon: "⏰" },
];

function App() {
  const [tab, setTab] = useState<TabKey>("today");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // 서버 시간 보정은 최대 1.5초만 기다린다(첫 화면 지연 방지)
    void Promise.race([syncServerTime(), new Promise((r) => setTimeout(r, 1500))]).finally(() => setReady(true));
    void flushPendingVotes();
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [tab]);

  return (
    <ToastProvider>
      <div className="app">
        <header className="app-head">
          <p className="app-head__title">오늘의배심원</p>
          <p className="app-head__sub">세대·성별이 갈리는 매일 1건 현실 판결</p>
        </header>
        <main className="app-main">
          {!ready ? null : tab === "today" ? (
            <TodayTab />
          ) : tab === "history" ? (
            <HistoryTab goToday={() => setTab("today")} />
          ) : (
            <AlarmTab />
          )}
        </main>
        <nav className="tabbar" aria-label="메뉴">
          {TABS.map((t) => (
            <button key={t.key} className={`tabbar__item ${tab === t.key ? "tabbar__item--on" : ""}`} aria-current={tab === t.key ? "page" : undefined} onClick={() => setTab(t.key)}>
              <span aria-hidden>{t.icon}</span>
              {t.label}
            </button>
          ))}
        </nav>
      </div>
    </ToastProvider>
  );
}

export default App;
