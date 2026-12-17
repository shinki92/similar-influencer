// 한 줄 변론 입력 검사. 걸리면 부드럽게 반려한다.
export const COMMENT_MAX = 200;

// 최소 금칙어 목록(욕설·혐오 표현). 운영하면서 보강한다.
const BANNED = [
  "씨발", "시발", "ㅅㅂ", "씨바", "병신", "ㅂㅅ", "좆", "개새끼", "새끼", "닥쳐", "꺼져",
  "미친놈", "미친년", "한남", "김치녀", "된장녀", "틀딱", "급식충", "맘충", "짱깨", "쪽바리", "장애인새끼",
];

const LINK_RE = /(https?:\/\/|www\.|\.(com|net|kr|co|me|io|ly)\b|open\.kakao|카톡\s*아이디|오픈\s*채팅)/i;
const PHONE_RE = /(01[016789]|0\d{1,2})[\s.-]?\d{3,4}[\s.-]?\d{4}/;

export type FilterResult = { ok: true; body: string } | { ok: false; message: string };

export function checkComment(input: string): FilterResult {
  const body = input.trim().replace(/\s+/g, " ");
  if (!body) return { ok: false, message: "한 마디를 적어 주세요." };
  if (body.length > COMMENT_MAX) return { ok: false, message: `${COMMENT_MAX}자 이내로 적어 주세요.` };
  if (LINK_RE.test(body) || PHONE_RE.test(body.replace(/\s/g, ""))) {
    return { ok: false, message: "링크·연락처는 남길 수 없어요." };
  }
  const compact = body.replace(/[\s.,!?~_\-*]/g, "");
  if (BANNED.some((w) => compact.includes(w))) {
    return { ok: false, message: "조금만 부드럽게 다시 적어 주실래요?" };
  }
  return { ok: true, body };
}
