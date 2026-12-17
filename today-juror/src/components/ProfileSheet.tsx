import { useEffect, useState } from "react";
import { AGE_GROUPS, AGE_LABEL, GENDERS, type AgeGroup, type Gender, type Profile } from "../lib/types";

/** 첫 투표 때 1회만 묻는 연령대·성별 시트. 건너뛸 수 없다(닫기 버튼 없음). */
export function ProfileSheet({ open, onDone }: { open: boolean; onDone: (p: Profile) => void }) {
  const [age, setAge] = useState<AgeGroup | null>(null);
  const [gender, setGender] = useState<Gender | null>(null);

  useEffect(() => {
    if (age && gender) onDone({ ageGroup: age, gender });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [age, gender]);

  if (!open) return null;
  return (
    <div className="sheet-dim" role="dialog" aria-modal="true" aria-labelledby="profile-title">
      <div className="sheet">
        <div className="sheet__grip" aria-hidden />
        <h2 id="profile-title" className="sheet__title">
          연령대와 성별을 알려 주세요
        </h2>
        <p className="muted small">결과를 세대·성별로 나눠 보여 드리기 위해서만 써요. 저장은 이 기기에만.</p>
        <p className="sheet__label">연령대</p>
        <div className="seg-group">
          {AGE_GROUPS.map((a) => (
            <button key={a} className={`seg-btn ${age === a ? "seg-btn--on" : ""}`} aria-pressed={age === a} onClick={() => setAge(a)}>
              {AGE_LABEL[a]}
            </button>
          ))}
        </div>
        <p className="sheet__label">성별</p>
        <div className="seg-group">
          {GENDERS.map((g) => (
            <button key={g} className={`seg-btn ${gender === g ? "seg-btn--on" : ""}`} aria-pressed={gender === g} onClick={() => setGender(g)}>
              {g === "m" ? "남성" : "여성"}
            </button>
          ))}
        </div>
        <p className="muted small center" style={{ marginTop: 16 }}>
          두 가지를 고르면 바로 투표돼요
        </p>
      </div>
    </div>
  );
}
