/**
 * 앱인토스 SDK 래퍼 (클립보드 · 외부 링크 · 공유)
 *
 * 토스 앱 밖(일반 브라우저)이나 구버전에서는 SDK 호출이 throw 할 수 있어서,
 * 모든 함수가 실패해도 앱이 죽지 않고 대체 동작으로 넘어가게 만들었어요.
 */
import { Clipboard, Device, Share } from '@apps-in-toss/web-framework';

function legacyCopy(text: string): boolean {
  try {
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.cssText = 'position:fixed;top:0;left:0;opacity:0;';
    document.body.appendChild(el);
    el.select();
    el.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    el.remove();
    return ok;
  } catch {
    return false;
  }
}

/** 텍스트를 클립보드에 복사해요. 성공 여부를 돌려줘요. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await Clipboard.setText(text);
    return true;
  } catch {
    // 토스 앱이 아니거나 권한이 없을 때 → 웹 표준 방식
  }
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // 아래 legacy 방식으로
  }
  return legacyCopy(text);
}

export type OpenLinkResult = 'opened' | 'copied' | 'failed';

/**
 * 외부 브라우저로 링크를 열어요.
 * WebView에서는 window.open이 막힐 수 있어 SDK의 Device.openURL을 먼저 쓰고,
 * 그래도 못 열면 URL을 복사해 줘요.
 */
export async function openExternalLink(url: string): Promise<OpenLinkResult> {
  try {
    await Device.openURL(url);
    return 'opened';
  } catch {
    // 토스 앱이 아닌 환경 → window.open 시도
  }
  try {
    const win = window.open(url, '_blank', 'noopener,noreferrer');
    if (win) return 'opened';
  } catch {
    // 아래 복사 폴백으로
  }
  return (await copyText(url)) ? 'copied' : 'failed';
}

export type ShareResult = 'shared' | 'copied' | 'failed';

/** 앱인토스 공유 시트로 결과를 공유해요. 지원되지 않으면 결과 복사로 대체해요. */
export async function shareText(text: string, ogImageUrl?: string): Promise<ShareResult> {
  let message = text;
  // 토스에서 바로 이 미니앱을 여는 공유 링크.
  // 미리보기 이미지(ogImageUrl)를 붙여 보고, 실패하면 이미지 없이 다시 만들어요.
  const attempts = ogImageUrl
    ? [{ path: 'intoss://igae-daesae', ogImageUrl }, { path: 'intoss://igae-daesae' }]
    : [{ path: 'intoss://igae-daesae' }];
  for (const params of attempts) {
    try {
      const link = await Share.createLink(params);
      if (link) {
        message = `${text}\n${link}`;
        break;
      }
    } catch {
      // 다음 방법으로
    }
  }
  try {
    await Share.sendMessage({ message });
    return 'shared';
  } catch {
    // 토스 앱이 아닌 환경 → Web Share API
  }
  try {
    if (typeof navigator.share === 'function') {
      await navigator.share({ text: message });
      return 'shared';
    }
  } catch (error) {
    if ((error as Error)?.name === 'AbortError') return 'shared'; // 사용자가 공유 시트를 닫음
  }
  return (await copyText(text)) ? 'copied' : 'failed';
}
