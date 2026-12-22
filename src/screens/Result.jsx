import { useEffect, useRef, useState } from "react";
import confetti from "canvas-confetti";

/** Rain confetti from both bottom corners for 3s. Fired when SGPA/CGPA ≥ 9. */
export function celebrate() {
  const duration = 3000;
  const end = Date.now() + duration;
  const defaults = {
    startVelocity: 30, spread: 360, ticks: 60, zIndex: 50, disableForReducedMotion: true,
  };
  const rand = (min, max) => Math.random() * (max - min) + min;

  const interval = setInterval(() => {
    const left = end - Date.now();
    if (left <= 0) return clearInterval(interval);
    const particleCount = 50 * (left / duration);
    confetti({ ...defaults, particleCount, origin: { x: rand(0.1, 0.3), y: Math.random() - 0.2 } });
    confetti({ ...defaults, particleCount, origin: { x: rand(0.7, 0.9), y: Math.random() - 0.2 } });
  }, 250);
}

/**
 * Shared result state for the SGPA & CGPA screens. `outcome` is the live
 * {ok, value, report, error} from calcSgpa/calcCgpa; it is only shown once the
 * student has asked for it, and then stays in step with further edits.
 * Submitting brings the result into view, or moves focus to the first bad field.
 */
export function useResult(outcome) {
  const [submits, setSubmits] = useState(0);
  const ref = useRef(null);
  const latest = useRef(outcome);
  latest.current = outcome;

  useEffect(() => {
    if (!submits) return;
    if (!latest.current.ok) {
      document.querySelector('main [aria-invalid="true"]')?.focus();
      return;
    }
    ref.current?.scrollIntoView({ block: "nearest" });
    if (latest.current.value >= 9.0) celebrate();
  }, [submits]);

  return { submitted: submits > 0, ref, submit: () => setSubmits((n) => n + 1) };
}

/** The action bar that stays in reach at the bottom of the screen while filling marks. */
export function ActionBar({ status, isError, action, onAction }) {
  return (
    <div className="action-bar">
      <p role="status" className={isError ? "is-error" : undefined}>{status}</p>
      <button type="button" className="button is-primary" onClick={onAction}>{action}</button>
    </div>
  );
}

/** The headline number, with the full breakdown one tap away. */
export function ResultCard({ report, outputRef }) {
  const { label, value, title, columns, rows, summary } = report;
  return (
    <section className="result card" ref={outputRef} aria-label={label}>
      <p>{label}</p>
      <p className="result-value">{value}</p>

      <details className="breakdown">
        <summary>{title}</summary>
        <table>
          <thead>
            <tr>{columns.map((col) => <th scope="col" key={col}>{col}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map(([name, ...cells], i) => (
              <tr key={i}>
                <th scope="row">{name}</th>
                {cells.map((cell, j) => <td key={j}>{cell}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
        <dl className="totals">
          {summary.map(([key, val]) => (
            <div key={key}><dt>{key}</dt><dd>{val}</dd></div>
          ))}
        </dl>
      </details>
    </section>
  );
}
