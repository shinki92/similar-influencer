import { useState } from "react";
import { checkComment, COMMENT_MAX } from "../lib/filter";
import { addLiked, getLiked } from "../lib/local";
import { store } from "../lib/store";
import { AGE_LABEL, GENDER_LABEL, type Comment } from "../lib/types";
import { useToast } from "./ui";

export function commentLabel(c: Comment): string {
  if (!c.ageGroup || !c.gender) return "배심원";
  return `${AGE_LABEL[c.ageGroup]} ${GENDER_LABEL[c.gender]}`;
}

export function CommentList({
  comments,
  options,
  limit,
  onChanged,
}: {
  comments: Comment[];
  options: string[];
  limit?: number;
  onChanged: () => void;
}) {
  const toast = useToast();
  const [liked, setLiked] = useState<string[]>(getLiked());
  const list = limit ? comments.slice(0, limit) : comments;

  const like = async (c: Comment) => {
    if (liked.includes(c.id) || c.mine) return;
    try {
      await store.likeComment(c.id);
      addLiked(c.id);
      setLiked(getLiked());
      onChanged();
    } catch {
      toast("지금은 공감을 남기지 못했어요");
    }
  };

  if (!list.length) return <p className="muted small">아직 변론이 없어요. 첫 한 마디를 남겨 보세요.</p>;
  return (
    <ul className="comments">
      {list.map((c) => (
        <li key={c.id} className={`comment ${c.mine ? "comment--mine" : ""}`}>
          <div className="comment__meta">
            <span className="tag tag--soft">{commentLabel(c)}</span>
            {c.optionIndex != null && options[c.optionIndex] && <span className="muted small">· {options[c.optionIndex]}</span>}
            {c.mine && <b className="mine-chip">내 한마디</b>}
          </div>
          {/* 변론은 항상 텍스트로만 렌더 */}
          <p className="comment__body">{c.body}</p>
          <button
            className={`like ${liked.includes(c.id) ? "like--on" : ""}`}
            onClick={() => like(c)}
            disabled={c.mine || liked.includes(c.id)}
            aria-label={`공감 ${c.likes}개${liked.includes(c.id) ? ", 공감함" : ""}`}
          >
            공감 {c.likes}
          </button>
        </li>
      ))}
    </ul>
  );
}

export function CommentWriter({
  onSubmit,
}: {
  onSubmit: (body: string) => Promise<"ok" | "already">;
}) {
  const toast = useToast();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    const r = checkComment(text);
    if (!r.ok) {
      setError(r.message);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await onSubmit(r.body);
      if (res === "already") toast("이 재판에는 이미 한 마디를 남겼어요");
      else {
        toast("변론을 남겼어요");
        setText("");
      }
    } catch {
      setError("지금은 저장하지 못했어요. 잠시 후 다시 시도해 주세요.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="writer">
      <label htmlFor="comment-input" className="sr-only">
        한 줄 변론
      </label>
      <textarea
        id="comment-input"
        value={text}
        maxLength={COMMENT_MAX}
        rows={2}
        placeholder="내 선택의 이유를 한 줄로 (200자 이내)"
        onChange={(e) => {
          setText(e.target.value);
          setError(null);
        }}
      />
      <div className="writer__foot">
        <span className={`small ${error ? "error" : "muted"}`}>{error ?? `${text.length}/${COMMENT_MAX}`}</span>
        <button className="btn btn--primary btn--small" disabled={busy || !text.trim()} onClick={submit}>
          남기기
        </button>
      </div>
    </div>
  );
}
