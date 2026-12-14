import { Notification } from '@apps-in-toss/web-framework';
import { Button, useToast } from '@toss/tds-mobile';
import { useState } from 'react';
import { NOTIFICATION_AGREED_KEY, NOTIFICATION_TEMPLATE_CODE } from '../config/notification';

function readAgreed(): boolean {
  try {
    return localStorage.getItem(NOTIFICATION_AGREED_KEY) === 'Y';
  } catch {
    return false;
  }
}

function writeAgreed(agreed: boolean) {
  try {
    if (agreed) localStorage.setItem(NOTIFICATION_AGREED_KEY, 'Y');
    else localStorage.removeItem(NOTIFICATION_AGREED_KEY);
  } catch {
    // 저장소를 못 쓰면 화면 상태만 유지
  }
}

function isAgreementSupported(): boolean {
  try {
    return Notification.requestAgreement.isSupported();
  } catch {
    return false; // 토스 앱이 아닌 환경
  }
}

const RESULT_MESSAGE = {
  newAgreement: '알림 신청 완료! 월·목에 만나요',
  alreadyAgreed: '이미 알림을 받고 계세요',
  agreementRejected: '알림을 받지 않으셨어요. 언제든 다시 켤 수 있어요.',
} as const;

const DAYS = ['월', '화', '수', '목', '금', '토', '일'];

export function AlarmTab() {
  const { openToast } = useToast();
  const [supported] = useState(isAgreementSupported);
  const [agreed, setAgreed] = useState(readAgreed);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  // 반드시 사용자가 이 버튼을 눌렀을 때만 호출해요(앱 시작 시 자동 호출 금지)
  const handleRequest = () => {
    if (pending) return;
    if (!isAgreementSupported()) {
      setMessage('토스 앱을 최신 버전으로 업데이트하면 알림을 받을 수 있어요');
      return;
    }

    setPending(true);
    let cleanup: (() => void) | undefined;
    const done = (text: string) => {
      setPending(false);
      setMessage(text);
      openToast(text);
      try {
        cleanup?.();
      } catch {
        // noop
      }
    };

    try {
      cleanup = Notification.requestAgreement({
        options: { templateCode: NOTIFICATION_TEMPLATE_CODE },
        onEvent: (result) => {
          const isAgreed = result.type !== 'agreementRejected';
          setAgreed(isAgreed);
          writeAgreed(isAgreed);
          done(RESULT_MESSAGE[result.type] ?? RESULT_MESSAGE.agreementRejected);
        },
        onError: (error) => {
          console.error(error);
          done(errorMessage(error));
        },
      });
    } catch (error) {
      console.error(error);
      done(errorMessage(error));
    }
  };

  return (
    <main className="screen">
      <header className="screen-head">
        <p className="eyebrow">주간 알림</p>
        <h1 className="title">
          매주 월요일·목요일,
          <br />새 밈이 올라오면 알려드려요.
        </h1>
      </header>

      <section className="alarm-hero" aria-label="알림 요일">
        <h2 className="title-sm" style={{ fontSize: 17 }}>
          월요일엔 새 테스트, 목요일엔 새 트렌드
        </h2>
        <ul className="alarm-days" aria-label="알림이 오는 요일: 월요일, 목요일">
          {DAYS.map((day) => (
            <li key={day} className={day === '월' || day === '목' ? 'on' : undefined} aria-hidden="true">
              {day}
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-16">
        <Button
          display="block"
          size="xlarge"
          variant={agreed ? 'weak' : 'fill'}
          disabled={!supported}
          loading={pending}
          onClick={handleRequest}
          aria-label={agreed ? '알림 설정 완료. 다시 눌러 알림 동의 다시 요청하기' : '알림 받기'}
        >
          {agreed ? '알림 설정 완료' : '알림 받기'}
        </Button>
      </div>

      <div aria-live="polite">
        {!supported ? (
          <p className="status-box">토스 앱을 최신 버전으로 업데이트하면 알림을 받을 수 있어요</p>
        ) : message ? (
          <p className="status-box">{message}</p>
        ) : agreed ? (
          <p className="status-box">알림을 받고 있어요. 다시 누르면 알림 동의를 다시 확인할 수 있어요.</p>
        ) : null}
      </div>

      <ul className="info-list">
        <li>알림은 새 테스트·트렌드 소식을 알릴 때만 보내요.</li>
        <li>로그인이나 회원가입이 없고, 개인정보를 수집하지 않아요.</li>
        <li>알림은 토스 앱 알림 설정에서 언제든 끌 수 있어요.</li>
      </ul>
    </main>
  );
}

function errorMessage(error: unknown): string {
  const e = error as { code?: string; name?: string; message?: string } | null;
  // UNSUPPORTED_APP_VERSION 은 SDK가 업데이트 안내 문구를 message에 담아 줘요 → 그대로 노출
  if ((e?.code === 'UNSUPPORTED_APP_VERSION' || e?.name === 'UNSUPPORTED_APP_VERSION') && e.message) return e.message;
  return '알림을 신청하지 못했어요. 잠시 후 다시 시도해 주세요.';
}
