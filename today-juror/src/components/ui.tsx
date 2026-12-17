import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";

/* ───────── 토스트 ───────── */

const ToastCtx = createContext<(msg: string) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const show = useCallback((m: string) => {
    setMsg(m);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMsg(null), 2200);
  }, []);
  return (
    <ToastCtx.Provider value={show}>
      {children}
      <div className={`toast ${msg ? "toast--on" : ""}`} role="status" aria-live="polite">
        {msg}
      </div>
    </ToastCtx.Provider>
  );
}

export const useToast = () => useContext(ToastCtx);

/* ───────── 카운트업(400ms) ───────── */

export function useCountUp(target: number, duration = 400): number {
  const [v, setV] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setV(Math.round(a + (target - a) * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
      else from.current = target;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return v;
}

export function CountUp({ value, suffix = "" }: { value: number; suffix?: string }) {
  const v = useCountUp(value);
  return (
    <>
      {v.toLocaleString("ko-KR")}
      {suffix}
    </>
  );
}

/* ───────── 기타 ───────── */

export function Skeleton() {
  return (
    <div className="stack" aria-busy="true" aria-label="불러오는 중">
      <div className="card skeleton" style={{ height: 220 }} />
      <div className="card skeleton" style={{ height: 160 }} />
    </div>
  );
}

export function DemoBadge({ show }: { show: boolean }) {
  return show ? <span className="demo-badge">데모 데이터</span> : null;
}

export function Tag({ children }: { children: ReactNode }) {
  return <span className="tag">{children}</span>;
}

export function ErrorCard({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="card center">
      <p className="muted">{message}</p>
      <button className="btn btn--weak" onClick={onRetry}>
        다시 시도
      </button>
    </div>
  );
}
