import { useEffect, useState } from "react";
import { ToastProvider } from "./components/ui";
import { syncServerTime } from "./lib/date";
import { flushPendingVotes } from "./lib/store";
import { NOTIFICATION_TEMPLATE_CODE } from "./config/notification";
import { AlarmTab } from "./screens/AlarmTab";
import { HistoryTab } from "./screens/HistoryTab";
import { TodayTab } from "./screens/TodayTab";

type TabKey = "today" | "history" | "alarm";

// 콘솔에서 알림 템플릿 코드를 받기 전에는 '아침 알림' 탭을 숨긴다(검수 시 동작 안 하는 기능 노출 방지)
const ALARM_READY = !NOTIFICATION_TEMPLATE_CODE.startsWith("REPLACE_");

const TABS: { key: TabKey; label: string; icon: string }[] = [
  { key: "today", label: "오늘의 안건", icon: "⚖️" },
  { key: "history", label: "지난 다수결", icon: "📜" },
  ...(ALARM_READY ? [{ key: "alarm" as const, label: "아침 알림", icon: "⏰" }] : []),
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
          <p className="app-head__title">1분 토론</p>
          <p className="app-head__sub">나만 그래?</p>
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
