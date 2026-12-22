import { useEffect, useMemo, useRef, useState } from "react";
import Selection from "../screens/Selection.jsx";
import Sgpa from "../screens/Sgpa.jsx";
import Cgpa from "../screens/Cgpa.jsx";
import Notes from "../screens/Notes.jsx";
import FormulaModal from "./FormulaModal.jsx";
import { getSubjects, branchFullName } from "../subjects/index.js";
import { loadState, saveState, migrateSplitMarks } from "../core/storage.js";

const TABS = [
  { id: "sgpa", label: "CGPA" },
  { id: "cgpa", label: "Overall CGPA" },
  { id: "notes", label: "Notes" },
];
const keyOf = (sel) => (sel ? `${sel.batch}|${sel.branch}|${sel.semester}` : null);

const initial = loadState();
if (initial.committed) {
  const initialSubjects = getSubjects(
    initial.committed.branch,
    Number(initial.committed.semester),
    initial.committed.batch,
  );
  if (initialSubjects) initial.marks = migrateSplitMarks(initialSubjects, initial.marks);
}

export default function App() {
  const [tab, setTab] = useState("sgpa");
  // The SGPA tab remembers whether you were choosing a semester or entering marks.
  const [sgpaView, setSgpaView] = useState("selection");
  const [selection, setSelection] = useState(initial.selection);
  const [committed, setCommitted] = useState(initial.committed);
  const [marks, setMarks] = useState(initial.marks);
  const [cgpa, setCgpa] = useState(initial.cgpa);
  const [selectionError, setSelectionError] = useState("");
  const [showModal, setShowModal] = useState(false);

  // Subjects currently loaded in the SGPA calculator (marks belong to these).
  const subjects = useMemo(
    () => (committed ? getSubjects(committed.branch, Number(committed.semester), committed.batch) : null),
    [committed],
  );

  // Debounced auto-save: one write per burst of edits, from any screen.
  useEffect(() => {
    const id = setTimeout(() => saveState({ committed, marks, cgpa }), 500);
    return () => clearTimeout(id);
  }, [committed, marks, cgpa]);

  const screen = tab === "sgpa" ? sgpaView : tab;

  // Start each new screen at the top with focus on its heading, so keyboard and
  // screen reader users land on the content that just changed.
  const shownScreen = useRef(screen);
  useEffect(() => {
    if (shownScreen.current === screen) return;
    shownScreen.current = screen;
    window.scrollTo(0, 0);
    document.querySelector("main h2")?.focus({ preventScroll: true });
  }, [screen]);

  const updateSelection = (field, value) => {
    setSelection((prev) => ({ ...prev, [field]: value }));
    setSelectionError("");
  };

  const proceedToSgpa = () => {
    const { batch, branch, semester } = selection;
    if (!batch) return setSelectionError("Please select a batch");
    if (!branch) return setSelectionError("Please select a branch");
    if (!semester) return setSelectionError("Please select a semester");
    if (!getSubjects(branch, Number(semester), batch)) {
      return setSelectionError("Data for this combination is not available yet");
    }

    // Switching to a different combination starts its marks fresh.
    if (keyOf(selection) !== keyOf(committed)) setMarks({});
    setCommitted({ batch, branch, semester });
    setSelectionError("");
    setSgpaView("marks");
  };

  // Committed marks are kept, so re-picking the same combination restores them.
  const changeSelection = () => {
    setSelection(committed);
    setSelectionError("");
    setSgpaView("selection");
  };

  // Picking a different semester starts fresh; warn before that discards anything.
  const clearsMarks =
    Boolean(committed && selection.batch && selection.branch && selection.semester) &&
    keyOf(selection) !== keyOf(committed) &&
    Object.values(marks).some((entry) => Object.values(entry).some(Boolean));

  const updateMark = (subjectId, field, value) =>
    setMarks((prev) => ({ ...prev, [subjectId]: { ...prev[subjectId], [field]: value } }));

  const updateCgpa = (index, field, value) =>
    setCgpa((prev) => prev.map((row, i) => (i === index ? { ...row, [field]: value } : row)));

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>

      <header className="app-bar">
        <h1>KJSSE CGPA Calculator</h1>
        <nav className="tabs" aria-label="Main">
          {TABS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-current={tab === id ? "page" : undefined}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </nav>
        <button type="button" className="button is-quiet" aria-haspopup="dialog" onClick={() => setShowModal(true)}>
          Formula
        </button>
      </header>

      <main id="main" tabIndex={-1}>
        {screen === "notes" && <Notes />}

        {screen === "selection" && (
          <Selection
            selection={selection}
            onChange={updateSelection}
            onProceed={proceedToSgpa}
            error={selectionError}
            clearsMarks={clearsMarks}
          />
        )}

        {screen === "marks" && subjects && (
          <Sgpa
            subjects={subjects}
            semester={committed.semester}
            description={`${branchFullName(committed.branch)}, batch ${committed.batch}`}
            marks={marks}
            onMarkChange={updateMark}
            onChangeSelection={changeSelection}
          />
        )}

        {screen === "cgpa" && <Cgpa cgpa={cgpa} onCgpaChange={updateCgpa} />}
      </main>

      <footer>
        <p>Made by <a href="https://aravarun.in/">Arav Arun</a></p>
      </footer>

      <FormulaModal open={showModal} onClose={() => setShowModal(false)} />
    </>
  );
}
