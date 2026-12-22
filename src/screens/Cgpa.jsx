import { useMemo } from "react";
import { calcCgpa } from "../core/gpa.js";
import { useResult, ActionBar, ResultCard } from "./Result.jsx";
import Field from "../app/Field.jsx";
import Trend from "./Trend.jsx";

const sgpaError = ({ sgpa }) => {
  const n = parseFloat(sgpa);
  return n < 0 || n > 10 ? "0 to 10 only" : "";
};
const creditsError = ({ credits }) => (parseFloat(credits) <= 0 ? "1 or more" : "");
const isEmpty = ({ sgpa, credits }) => sgpa === "" && credits === "";
const isFilled = ({ sgpa, credits }) => sgpa !== "" && credits !== "";

export default function Cgpa({ cgpa, onCgpaChange, onClearRow, onClearAll }) {
  const outcome = useMemo(
    () => (cgpa.some((row) => sgpaError(row) || creditsError(row))
      ? { ok: false, error: "Check the marked values" }
      : calcCgpa(cgpa)),
    [cgpa],
  );
  const { submitted, ref, submit } = useResult(outcome);

  const trend = cgpa
    .map((row, i) => ({ ...row, semester: i + 1 }))
    .filter((row) => isFilled(row) && !sgpaError(row) && !creditsError(row))
    .map(({ semester, sgpa }) => ({ semester, sgpa: parseFloat(sgpa) }));

  const filled = cgpa.filter(isFilled).length;
  let status = `${filled} ${filled === 1 ? "semester" : "semesters"} added`;
  if (submitted) status = outcome.ok ? `CGPA ${outcome.report.value}` : outcome.error;

  return (
    <>
      <div className="screen-head">
        <div>
          <h2 tabIndex={-1}>Overall CGPA</h2>
          <p>Fill in the semesters you have finished.</p>
        </div>
        <button type="button" className="button is-quiet is-clear" disabled={cgpa.every(isEmpty)} onClick={onClearAll}>
          Clear all
        </button>
      </div>

      <div className="filling">
        <div className="cards is-semesters">
          {cgpa.map((row, i) => (
            <div className="card semester" key={i} role="group" aria-labelledby={`semester-${i}`}>
              <div className="semester-head">
                <h3 id={`semester-${i}`}>Semester {i + 1}</h3>
                <button type="button" className="button is-quiet is-clear" disabled={isEmpty(row)}
                  aria-label={`Clear semester ${i + 1}`} onClick={() => onClearRow(i)}>
                  Clear
                </button>
              </div>
              <Field label="SGPA" max={10} step="0.01" value={row.sgpa} error={sgpaError(row)}
                onChange={(e) => onCgpaChange(i, "sgpa", e.target.value)} />
              <Field label="Credits" step="1" value={row.credits} error={creditsError(row)}
                onChange={(e) => onCgpaChange(i, "credits", e.target.value)} />
            </div>
          ))}
        </div>

        <ActionBar status={status} isError={submitted && !outcome.ok} action="Calculate CGPA" onAction={submit} />
      </div>

      {submitted && outcome.ok && <ResultCard report={outcome.report} outputRef={ref} />}
      {trend.length > 1 && <Trend points={trend} />}
    </>
  );
}
