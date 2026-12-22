import { BATCHES, BRANCHES, SEMESTERS, getSubjects } from "../subjects/index.js";

const BRANCH_IDS = BRANCHES.map((b) => b.id);

/** Whether any subject data exists for the given lists of batches, branches and semesters. */
const hasData = (batches, branches, semesters) =>
  batches.some((batch) =>
    branches.some((branch) => semesters.some((sem) => getSubjects(branch, sem, batch))));

function Picker({ name, label, value, options, onChange }) {
  return (
    <div className="field">
      <label htmlFor={`pick-${name}`}>{label}</label>
      <select id={`pick-${name}`} value={value} onChange={(e) => onChange(name, e.target.value)}>
        <option value="">Select</option>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value} disabled={!opt.available && opt.value !== value}>
            {opt.label}{opt.available ? "" : " (not added yet)"}
          </option>
        ))}
      </select>
    </div>
  );
}

export default function Selection({ selection, onChange, onProceed, error, hasSavedMarks, onClearEverything }) {
  const batches = selection.batch ? [selection.batch] : BATCHES;
  const branches = selection.branch ? [selection.branch] : BRANCH_IDS;

  return (
    <form
      className="picker card"
      onSubmit={(e) => {
        e.preventDefault();
        onProceed();
      }}
    >
      <h2 tabIndex={-1}>Choose your semester</h2>

      <div className="picker-fields">
        <Picker name="batch" label="Batch" value={selection.batch} onChange={onChange}
          options={BATCHES.map((batch) => ({ value: batch, label: batch, available: true }))} />
        <Picker name="branch" label="Branch" value={selection.branch} onChange={onChange}
          options={BRANCHES.map(({ id, label }) => (
            { value: id, label, available: hasData(batches, [id], SEMESTERS) }))} />
        <Picker name="semester" label="Semester" value={selection.semester} onChange={onChange}
          options={SEMESTERS.map((sem) => (
            { value: String(sem), label: `Semester ${sem}`, available: hasData(batches, branches, [sem]) }))} />
      </div>

      <button type="submit" className="button is-primary">Enter marks</button>
      <p className="is-error" role="alert">{error}</p>
      {!error && hasSavedMarks && <p className="note">Your saved marks for this semester will open.</p>}
      {onClearEverything && (
        <button type="button" className="button is-quiet" onClick={onClearEverything}>Clear all saved data</button>
      )}
    </form>
  );
}
