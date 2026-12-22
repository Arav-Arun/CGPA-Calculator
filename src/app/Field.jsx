import { useId } from "react";

/** A labelled number input with its maximum in the label and its error attached. */
export default function Field({ label, max, error, quietError, ...inputProps }) {
  const id = useId();

  return (
    <div className="field">
      <label htmlFor={id}>{label}{max !== undefined && ` (out of ${max})`}</label>
      <input
        id={id}
        type="number"
        inputMode="decimal"
        min="0"
        max={max}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        {...inputProps}
      />
      {error && <p className={quietError ? "sr-only" : "field-error"} id={`${id}-error`}>{error}</p>}
    </div>
  );
}
