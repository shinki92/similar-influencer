import { useState } from "react";
import { BannerAd } from "../components/BannerAd";
import { getNotifyAgreed, setNotifyAgreed } from "../lib/local";
import { isNotificationSupported, requestNotificationAgreement } from "../lib/sdk";

export function AlarmTab() {
  const [agreed, setAgreed] = useState(getNotifyAgreed());
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const supported = isNotificationSupported();

  // 반드시 버튼을 눌렀을 때만 동의를 요청한다.
  const onRequest = async () => {
    if (!supported || busy) return;
    setBusy(true);
    const r = await requestNotificationAgreement();
    setBusy(false);
    switch (r.type) {
      case "newAgreement":
        setNotifyAgreed(true);
        setAgreed(true);
        setMessage("알림 신청 완료! 내일 아침 8시에 만나요");
        break;
      case "alreadyAgreed":
        setNotifyAgreed(true);
        setAgreed(true);
        setMessage("이미 알림을 받고 계세요");
        break;
      case "agreementRejected":
        setNotifyAgreed(false);
        setAgreed(false);
        setMessage("알림을 받지 않으셨어요. 언제든 다시 켤 수 있어요.");
        break;
      case "error":
        setMessage(r.message);
        break;
    }
  };

  return (
    <div className="stack">
      <div className="card alarm">
        <div className="alarm__icon" aria-hidden>
          ⏰
        </div>
        <h1 className="question">매일 아침 8시, 오늘의 안건이 올라오면 알려드려요.</h1>
        <p className="context">투표 알림만 보내요. 광고나 이벤트 문자는 보내지 않아요.</p>
        {agreed && <p className="pill pill--major">알림 신청 완료 · 매일 아침 8시</p>}
        {!supported && <p className="muted small">토스 앱을 최신 버전으로 업데이트하면 알림을 받을 수 있어요</p>}
        {message && (
          <p className="alarm__msg" role="status">
            {message}
          </p>
        )}
      </div>
      <button className="btn btn--primary btn--block btn--large" onClick={onRequest} disabled={!supported || busy}>
        {busy ? "요청 중…" : agreed ? "알림 다시 신청하기" : "알림 받기"}
      </button>
      {/* 버튼 바로 위가 아닌, 하단 여백 아래에만 배너 */}
      <div style={{ height: 32 }} />
      <BannerAd />
    </div>
  );
}
