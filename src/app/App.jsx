import { useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import Selection from "../screens/Selection.jsx";
import Sgpa from "../screens/Sgpa.jsx";
import Cgpa from "../screens/Cgpa.jsx";
import Notes from "../screens/Notes.jsx";
import FormulaModal from "./FormulaModal.jsx";
import UndoBar from "./UndoBar.jsx";
import { Link, navigate, PATHS, useRoute } from "./router.jsx";
import { getSubjects, branchFullName } from "../subjects/index.js";
import { KEY, emptyCgpa, hasMarks, keyOf, loadState, saveState, migrateSplitMarks } from "../core/storage.js";

const TABS = [
  { label: "SGPA", to: PATHS.sgpa, routes: ["sgpa", "choose"] },
  { label: "Overall CGPA", to: PATHS.cgpa, routes: ["cgpa"] },
  { label: "Notes", to: PATHS.notes, routes: ["notes"] },
];
const NO_SELECTION = { batch: "", branch: "", semester: "" };
const NO_MARKS = {};

/** Saved state, with every semester's marks brought up to date with the current subjects. */
function restore() {
  const state = loadState();
  const marksBySemester = Object.fromEntries(
    Object.entries(state.marksBySemester).map(([key, marks]) => {
      const [batch, branch, semester] = key.split("|");
      const subjects = getSubjects(branch, Number(semester), batch);
      return [key, subjects ? migrateSplitMarks(subjects, marks) : marks];
    }),
  );
  return { ...state, marksBySemester };
}

const initial = restore();

export default function App() {
  const route = useRoute();
  const [selection, setSelection] = useState(initial.selection);
  const [committed, setCommitted] = useState(initial.committed);
  const [marksBySemester, setMarksBySemester] = useState(initial.marksBySemester);
  const [cgpa, setCgpa] = useState(initial.cgpa);
  const [selectionError, setSelectionError] = useState("");
  const [showModal, setShowModal] = useState(false);
  // What the last Clear removed: { message, before }.
  const [cleared, setCleared] = useState(null);
  // Bumped when a screen's values are cleared or restored, so it also drops its results and errors.
  const [resets, setResets] = useState(0);

  // Subjects currently loaded in the SGPA calculator.
  const subjects = useMemo(
    () => (committed ? getSubjects(committed.branch, Number(committed.semester), committed.batch) : null),
    [committed],
  );
  const committedKey = keyOf(committed);
  const marks = marksBySemester[committedKey] ?? NO_MARKS;

  // The state storage already holds. Only this tab's own edits are written, never
  // what it has just read, or a background tab could put old values back.
  const stored = useRef(initial);

  // Debounced auto-save: one write per burst of edits, from any screen.
  useEffect(() => {
    const last = stored.current;
    if (last.committed === committed && last.marksBySemester === marksBySemester && last.cgpa === cgpa) return;
    const id = setTimeout(() => saveState({ committed, marksBySemester, cgpa }), 500);
    return () => clearTimeout(id);
  }, [committed, marksBySemester, cgpa]);

  // Follow edits made in another tab.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== KEY) return;
      const state = restore();
      stored.current = state;
      setCommitted(state.committed);
      setMarksBySemester(state.marksBySemester);
      setCgpa(state.cgpa);
      setCleared(null);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // First visits start on the picker, returning students on their marks.
  let screen = route.name;
  if (screen === "sgpa") screen = subjects ? "marks" : "choose";

  // Focus each new screen's heading, so keyboard and screen reader users land on
  // the content that just changed.
  const place = `${screen}|${route.folder}`;
  const shownPlace = useRef(place);
  useEffect(() => {
    if (shownPlace.current === place) return;
    shownPlace.current = place;
    setCleared(null);
    document.querySelector("main h2")?.focus({ preventScroll: true });
  }, [place]);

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

    setCommitted({ batch, branch, semester });
    setSelectionError("");
    // On a first visit the picker is shown at "/", so give it its own address for Back.
    if (route.name !== "choose") navigate(PATHS.choose, { replace: true });
    navigate(PATHS.sgpa);
  };

  const startChanging = () => {
    setSelection(committed);
    setSelectionError("");
  };

  const updateMark = (subjectId, field, value) => {
    setCleared(null);
    setMarksBySemester((prev) => {
      const current = prev[committedKey] ?? {};
      return { ...prev, [committedKey]: { ...current, [subjectId]: { ...current[subjectId], [field]: value } } };
    });
  };

  const updateCgpa = (index, field, value) => {
    setCleared(null);
    setCgpa((prev) => prev.map((row, i) => (i === index ? { ...row, [field]: value } : row)));
  };

  const rememberForUndo = (message) =>
    setCleared({ message, before: { selection, committed, marksBySemester, cgpa } });

  const clearMarks = () => {
    rememberForUndo(`Semester ${committed.semester} marks cleared`);
    setMarksBySemester(({ [committedKey]: _, ...others }) => others);
    setResets((n) => n + 1);
  };

  const clearCgpaRow = (index) => {
    rememberForUndo(`Semester ${index + 1} cleared`);
    setCgpa((prev) => prev.map((row, i) => (i === index ? { sgpa: "", credits: "" } : row)));
  };

  const clearCgpa = () => {
    rememberForUndo("All semesters cleared");
    setCgpa(emptyCgpa());
    setResets((n) => n + 1);
  };

  const clearEverything = () => {
    rememberForUndo("All marks and CGPA cleared");
    setSelection(NO_SELECTION);
    setCommitted(null);
    setMarksBySemester({});
    setCgpa(emptyCgpa());
    setSelectionError("");
  };

  const undoClear = () => {
    const { before } = cleared;
    flushSync(() => {
      setSelection(before.selection);
      setCommitted(before.committed);
      setMarksBySemester(before.marksBySemester);
      setCgpa(before.cgpa);
      setCleared(null);
      setResets((n) => n + 1);
    });
    document.querySelector("main h2")?.focus({ preventScroll: true });
  };

  const hasAnything = Object.values(marksBySemester).some(hasMarks) || cgpa.some((row) => row.sgpa || row.credits);

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>

      <header className="app-bar">
        <h1><img src="/favicon.svg" alt="" width="28" height="28" />KJSSE Toolkit</h1>
        <nav className="tabs" aria-label="Main">
          {TABS.map(({ label, to, routes }) => (
            <Link key={label} to={to} aria-current={routes.includes(route.name) ? "page" : undefined}>
              {label}
            </Link>
          ))}
        </nav>
        <button type="button" className="button is-quiet" aria-haspopup="dialog" onClick={() => setShowModal(true)}>
          Formula
        </button>
      </header>

      <main id="main" tabIndex={-1}>
        {screen === "notes" && <Notes key={route.folder} folder={route.folder} />}

        {screen === "choose" && (
          <Selection
            selection={selection}
            onChange={updateSelection}
            onProceed={proceedToSgpa}
            error={selectionError}
            hasSavedMarks={hasMarks(marksBySemester[keyOf(selection)])}
            onClearEverything={hasAnything ? clearEverything : undefined}
          />
        )}

        {screen === "marks" && (
          <Sgpa
            key={`${committedKey}|${resets}`}
            subjects={subjects}
            semester={committed.semester}
            description={`${branchFullName(committed.branch)}, batch ${committed.batch}`}
            marks={marks}
            onMarkChange={updateMark}
            onChangeSelection={startChanging}
            onClear={hasMarks(marks) ? clearMarks : undefined}
          />
        )}

        {screen === "cgpa" && (
          <Cgpa key={resets} cgpa={cgpa} onCgpaChange={updateCgpa} onClearRow={clearCgpaRow} onClearAll={clearCgpa} />
        )}
      </main>

      {cleared && (
        <UndoBar key={cleared.message} message={cleared.message} onUndo={undoClear} onDismiss={() => setCleared(null)} />
      )}

      <footer>
        <p>Made by <a href="https://aravarun.in/">Arav Arun</a></p>
      </footer>

      <FormulaModal open={showModal} onClose={() => setShowModal(false)} />
    </>
  );
}
