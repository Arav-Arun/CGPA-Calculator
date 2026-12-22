import { useId, useMemo, useState } from "react";
import { calcSubject, predictEse, calcSgpa } from "../core/gpa.js";
import { useResult, ActionBar, ResultCard } from "./Result.jsx";
import Field from "../app/Field.jsx";
import { Link, PATHS } from "../app/router.jsx";

/** "42 in ESE for a 10", or why that pointer is already settled. */
const predictionText = ({ kind, need, pointer }) => {
  if (kind === "fail") return `${pointer} not possible`;
  if (kind === "secured") return `${pointer} secured`;
  return `${need} in ESE for a ${pointer}`;
};

/** Out-of-range marks are flagged straight away, blanks only after submitting. */
function markError(value = "", max, submitted) {
  if (value === "") return submitted ? "Enter marks" : "";
  const n = parseFloat(value);
  return n >= 0 && n <= max ? "" : `0 to ${max} only`;
}

function SubjectCard({ subject, entry, submitted, onChange }) {
  const id = useId();
  const [asked, setAsked] = useState(false);
  const result = useMemo(() => calcSubject(subject, entry), [subject, entry]);
  const prediction = useMemo(() => predictEse(subject, entry), [subject, entry]);

  return (
    <div className="card subject" role="group" aria-labelledby={`${id}-name`}>
      <h3 id={`${id}-name`}>{subject.name}</h3>

      {subject.hasOptions && subject.options && (
        <div className="field">
          <label htmlFor={`${id}-elective`}>Elective</label>
          <select
            id={`${id}-elective`}
            value={entry.elective ?? ""}
            onChange={(e) => onChange("elective", e.target.value)}
          >
            <option value="">Choose your elective</option>
            {subject.options.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>
      )}

      {subject.fields.map((field) => (
        <Field
          key={field.name}
          label={field.label}
          max={field.max}
          step="any"
          placeholder="Enter marks"
          value={entry[field.name] ?? ""}
          error={markError(entry[field.name], field.max, submitted || asked)}
          quietError={(entry[field.name] ?? "") === ""}
          onChange={(e) => onChange(field.name, e.target.value)}
        />
      ))}

      <Field
        label="Highest total marks"
        max={subject.defaultHighest}
        step="any"
        placeholder={`Leave blank to assume ${subject.defaultHighest}`}
        value={entry.highest ?? ""}
        error={parseFloat(entry.highest) > subject.defaultHighest ? `${subject.defaultHighest} or less` : ""}
        onChange={(e) => onChange("highest", e.target.value)}
      />

      {prediction && (
        <p className="note">{predictionText(prediction.p10)}, {predictionText(prediction.p9)}</p>
      )}

      <button type="button" className="button is-subject" onClick={() => setAsked(true)}>
        Calculate Subject Pointer
      </button>

      {/* Always present, so screen readers announce the result when it appears. */}
      <div role="status">
        {(asked || submitted) && result.valid && (
          <dl className="subject-result">
            <div><dt>Total marks</dt><dd>{result.total} / {result.highest}</dd></div>
            <div><dt>Percentage</dt><dd>{result.percentage.toFixed(2)}%</dd></div>
            <div className="is-pointer"><dt>Subject pointer</dt><dd>{result.gradePoint}</dd></div>
          </dl>
        )}
        {asked && !result.valid && <p className="is-error">{result.error}</p>}
      </div>
    </div>
  );
}

export default function Sgpa({ subjects, semester, description, marks, onMarkChange, onChangeSelection, onClear }) {
  const outcome = useMemo(() => calcSgpa(subjects, marks, semester), [subjects, marks, semester]);
  const left = useMemo(
    () => subjects.filter((s) => !calcSubject(s, marks[s.id]).valid).length,
    [subjects, marks],
  );
  const { submitted, ref, submit } = useResult(outcome);

  let status = `${subjects.length - left} of ${subjects.length} filled`;
  if (submitted) status = outcome.ok ? `SGPA ${outcome.report.value}` : `${left} left to fill`;

  return (
    <>
      <div className="screen-head is-marks">
        <h2 tabIndex={-1}>Semester {semester}</h2>
        <div className="screen-actions">
          <button type="button" className="button is-quiet is-clear" aria-label="Clear marks" disabled={!onClear} onClick={onClear}>
            Clear
          </button>
          <Link className="button" to={PATHS.choose} onClick={onChangeSelection}>Change</Link>
        </div>
        <p>{description}</p>
      </div>

      <div className="filling">
        <div className="cards">
          {subjects.map((subject) => (
            <SubjectCard
              key={subject.id}
              subject={subject}
              entry={marks[subject.id] ?? {}}
              submitted={submitted}
              onChange={(field, value) => onMarkChange(subject.id, field, value)}
            />
          ))}
        </div>

        <ActionBar status={status} isError={submitted && !outcome.ok} action="Calculate SGPA" onAction={submit} />
      </div>

      {submitted && outcome.ok && <ResultCard report={outcome.report} outputRef={ref} />}
    </>
  );
}
