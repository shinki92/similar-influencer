// 라이브러리 없이 CSS 가로 누적 막대.
import { percents, SMALL_SAMPLE, sum } from "../lib/tally";
import { AGE_GROUPS, AGE_LABEL, GENDERS, GENDER_LABEL, type Counts, type Tally } from "../lib/types";

export const OPTION_COLORS = ["var(--opt0)", "var(--opt1)", "var(--opt2)"];

export function Legend({ options }: { options: string[] }) {
  return (
    <ul className="legend">
      {options.map((o, i) => (
        <li key={i}>
          <i style={{ background: OPTION_COLORS[i] }} aria-hidden />
          {o}
        </li>
      ))}
    </ul>
  );
}

function StackRow({ label, counts, options }: { label: string; counts: Counts; options: string[] }) {
  const n = sum(counts);
  const pct = percents(counts);
  const small = n < SMALL_SAMPLE;
  const aria =
    n === 0
      ? `${label}: 아직 없음`
      : `${label} ${n}명: ` + options.map((o, i) => `${o} ${pct[i] ?? 0}%`).join(", ") + (small ? " (표본 적음)" : "");
  return (
    <div className={`stack-row ${small ? "stack-row--small" : ""}`} role="img" aria-label={aria}>
      <span className="stack-row__label">{label}</span>
      <div className="stack-row__bar">
        {n === 0 ? (
          <span className="stack-row__empty">아직 없음</span>
        ) : (
          counts.map((_, i) =>
            (pct[i] ?? 0) > 0 ? (
              <span
                key={i}
                className={`seg seg--${i}`}
                style={{ width: `${pct[i]}%`, background: OPTION_COLORS[i] }}
                title={`${options[i]} ${pct[i]}%`}
              >
                {(pct[i] ?? 0) >= 12 ? `${pct[i]}%` : ""}
              </span>
            ) : null,
          )
        )}
      </div>
      <span className="stack-row__meta">{small && n > 0 ? "표본 적음" : `${n}명`}</span>
    </div>
  );
}

export function CrossCharts({ tally, options }: { tally: Tally; options: string[] }) {
  return (
    <>
      <div className="card">
        <h3 className="card__title">세대별</h3>
        <Legend options={options} />
        {AGE_GROUPS.map((a) => (
          <StackRow key={a} label={AGE_LABEL[a]} counts={tally.byAge[a]} options={options} />
        ))}
      </div>
      <div className="card">
        <h3 className="card__title">성별</h3>
        <Legend options={options} />
        {GENDERS.map((g) => (
          <StackRow key={g} label={GENDER_LABEL[g]} counts={tally.byGender[g]} options={options} />
        ))}
      </div>
    </>
  );
}

/** 전체 비율 막대(선택지별 1줄) */
export function TotalBars({ tally, options, mine }: { tally: Tally; options: string[]; mine: number | null }) {
  const pct = percents(tally.total);
  return (
    <div className="total-bars">
      {options.map((o, i) => (
        <div key={i} className={`total-bar ${mine === i ? "total-bar--mine" : ""}`}>
          <div className="total-bar__head">
            <span>
              {o}
              {mine === i && <b className="mine-chip">내 선택</b>}
            </span>
            <strong>{pct[i] == null ? "—" : `${pct[i]}%`}</strong>
          </div>
          <div className="total-bar__track">
            <span style={{ width: `${pct[i] ?? 0}%`, background: OPTION_COLORS[i] }} />
          </div>
        </div>
      ))}
    </div>
  );
}
