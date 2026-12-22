/**
 * 테스트 결과를 세로형(1080×1350) 이미지로 그려요. 인스타 스토리·피드, 카톡에 올리기 좋은 비율이에요.
 * 외부 이미지나 서버 없이 canvas로만 그려서 오프라인에서도 동작해요.
 */
import { File } from '@apps-in-toss/web-framework';
import type { QuizResult } from './quiz';

const W = 1080;
const H = 1350;
const BLUE = '#3182F6';

function fontFamily(): string {
  try {
    const f = getComputedStyle(document.body).fontFamily;
    if (f) return f;
  } catch {
    // noop
  }
  return '"Toss Product Sans", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** 폭을 넘으면 글자 크기를 줄여서 한 줄에 맞춰요. */
function fitText(ctx: CanvasRenderingContext2D, text: string, weight: number, size: number, maxWidth: number, family: string) {
  let s = size;
  ctx.font = `${weight} ${s}px ${family}`;
  while (s > 24 && ctx.measureText(text).width > maxWidth) {
    s -= 2;
    ctx.font = `${weight} ${s}px ${family}`;
  }
}

export function drawResultImage(result: QuizResult, keywords: string[]): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas unsupported');
  const family = fontFamily();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  // 배경
  ctx.fillStyle = BLUE;
  ctx.fillRect(0, 0, W, H);

  // 상단 앱 이름
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = `700 44px ${family}`;
  ctx.fillText('젊으니테스트', W / 2, 150);

  // 흰 카드
  const cx = 90;
  const cy = 220;
  const cw = W - 180;
  const ch = 880;
  ctx.fillStyle = '#FFFFFF';
  roundRect(ctx, cx, cy, cw, ch, 56);
  ctx.fill();

  ctx.fillStyle = '#4E5968';
  ctx.font = `600 48px ${family}`;
  ctx.fillText('내 트렌드 나이는', W / 2, cy + 150);

  // 나이 (가장 크게)
  ctx.fillStyle = BLUE;
  ctx.font = `800 260px ${family}`;
  ctx.fillText(`${result.trendAge}세`, W / 2, cy + 450);

  // 점수 알약
  const scoreText = `${result.total}문제 중 ${result.score}개 정답`;
  ctx.font = `700 44px ${family}`;
  const pw = ctx.measureText(scoreText).width + 80;
  ctx.fillStyle = '#E8F3FF';
  roundRect(ctx, (W - pw) / 2, cy + 510, pw, 84, 42);
  ctx.fill();
  ctx.fillStyle = '#1B64DA';
  ctx.fillText(scoreText, W / 2, cy + 568);

  // 한 줄 코멘트
  ctx.fillStyle = '#333D4B';
  fitText(ctx, result.comment, 600, 40, cw - 100, family);
  ctx.fillText(result.comment, W / 2, cy + 690);

  // 이번 주 키워드
  if (keywords.length > 0) {
    const line = `이번 주 키워드  ${keywords.join(' · ')}`;
    ctx.fillStyle = '#8B95A1';
    fitText(ctx, line, 500, 36, cw - 100, family);
    ctx.fillText(line, W / 2, cy + 790);
  }

  // 하단 안내
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `700 46px ${family}`;
  ctx.fillText('너도 풀어봐', W / 2, 1210);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = `500 38px ${family}`;
  ctx.fillText("토스에서 '젊으니테스트' 검색", W / 2, 1270);

  return canvas;
}

export type SaveImageResult = 'saved' | 'downloaded' | 'failed';

function isSaveSupported(): boolean {
  try {
    return File.saveBase64.isSupported();
  } catch {
    return false;
  }
}

/** 결과 이미지를 기기에 저장해요. 토스 앱이 아니면 브라우저 다운로드로 대신해요. */
export async function saveResultImage(result: QuizResult, keywords: string[]): Promise<SaveImageResult> {
  let dataUrl: string;
  try {
    dataUrl = drawResultImage(result, keywords).toDataURL('image/png');
  } catch {
    return 'failed';
  }
  const fileName = `young-test-${result.trendAge}.png`;

  if (isSaveSupported()) {
    try {
      await File.saveBase64({ data: dataUrl.split(',')[1] ?? '', fileName, mimeType: 'image/png' });
      return 'saved';
    } catch {
      return 'failed';
    }
  }

  try {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    return 'downloaded';
  } catch {
    return 'failed';
  }
}
