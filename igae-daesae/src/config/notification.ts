/**
 * 알림(기능성 푸시) 동의 템플릿 코드
 *
 * ⚠️ 앱인토스 콘솔 > 미니앱 > 스마트발송에서 만든 템플릿 코드로 교체하세요.
 *    이 앱은 알림을 보내는 서버가 없어요. "매주 월·목 새 트렌드 알림" 캠페인은
 *    콘솔 스마트발송에서 직접 발송하는 것을 전제로 해요.
 */
export const NOTIFICATION_TEMPLATE_CODE: string = 'REPLACE_WITH_CONSOLE_TEMPLATE_CODE';

/**
 * 템플릿 코드가 아직 없으면(콘솔 푸시알림은 앱 정보 검토가 끝나야 만들 수 있어요)
 * 알림 탭과 알림 버튼을 아예 보여주지 않아요. 코드를 넣으면 자동으로 다시 나타나요.
 */
export const NOTIFICATION_ENABLED = !NOTIFICATION_TEMPLATE_CODE.startsWith('REPLACE_WITH');

/** 알림 동의 여부를 기억하는 localStorage 키 (탭 ③ UI 상태 전용, 개인정보 아님) */
export const NOTIFICATION_AGREED_KEY = 'igds:notification-agreed';
