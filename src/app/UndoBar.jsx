import { useEffect, useRef } from "react";
import CloseButton from "./CloseButton.jsx";

/** Says what was cleared and offers it back. Stays until the next edit, screen change or dismissal. */
export default function UndoBar({ message, onUndo, onDismiss }) {
  const undo = useRef(null);
  // The Clear button that was pressed is gone, so hand focus to its opposite.
  useEffect(() => undo.current?.focus({ preventScroll: true }), []);

  return (
    <div className="undo-bar" role="group" aria-label="Undo clearing">
      <p id="undo-message">{message}</p>
      <button type="button" className="button is-quiet" ref={undo} aria-describedby="undo-message" onClick={onUndo}>
        Undo
      </button>
      <CloseButton label="Dismiss" onClick={onDismiss} />
    </div>
  );
}
