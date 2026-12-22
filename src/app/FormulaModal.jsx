import { useEffect, useRef } from "react";
import CloseButton from "./CloseButton.jsx";

const GRADE_TABLE = [
  ["80% and above", "10", "O"],
  ["70% – 79%", "9", "A+"],
  ["60% – 69%", "8", "A"],
  ["55% – 59%", "7", "B+"],
  ["50% – 54%", "6", "B"],
  ["45% – 49%", "5", "C"],
  ["40% – 44%", "4", "P (Pass)"],
  ["Below 40%", "0", "F (Fail)"],
];

const FORMULAS = [
  ["Percentage", "Your total / Highest marks × 100", "85 / 100 × 100 = 85%, so pointer 10"],
  ["Credit points", "Pointer × Subject credits", "10 × 4 = 40"],
  ["SGPA", "Total credit points / Total credits", "200 / 22 = 9.09"],
  ["CGPA", "Sum of (SGPA × Credits) / Total credits", "(9.0 × 21 + 9.5 × 20) / 41 = 9.24"],
];

/** Native <dialog>: the browser handles the focus trap, Escape and focus return. */
export default function FormulaModal({ open, onClose }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="guide"
      aria-labelledby="guide-title"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="guide-body">
        <div className="guide-head">
          <h2 id="guide-title">How it's calculated</h2>
          <CloseButton label="Close" onClick={onClose} />
        </div>

        <dl className="formulas">
          {FORMULAS.map(([name, formula, example]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{formula}<small>Example: {example}</small></dd>
            </div>
          ))}
        </dl>

        <table>
          <caption>Grade scale</caption>
          <thead>
            <tr><th scope="col">Marks</th><th scope="col">Pointer</th><th scope="col">Grade</th></tr>
          </thead>
          <tbody>
            {GRADE_TABLE.map(([marks, point, grade]) => (
              <tr key={point}><th scope="row">{marks}</th><td>{point}</td><td>{grade}</td></tr>
            ))}
          </tbody>
        </table>

        <h3>Passing rules</h3>
        <ul className="rules">
          <li>You need at least 40% in each component to pass.</li>
          <li>You need 60% of total credits in First Year.</li>
          <li>ESE and CA are separate passing heads for theory courses.</li>
        </ul>
      </div>
    </dialog>
  );
}
