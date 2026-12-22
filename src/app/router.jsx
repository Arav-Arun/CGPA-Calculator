import { useMemo, useSyncExternalStore } from "react";

/**
 * Every screen has its own address, so Back works and links can be shared:
 *   /                  marks for the chosen semester (or the picker, on a first visit)
 *   /choose-semester   the picker
 *   /overall-cgpa
 *   /notes?folder=Sem 1/BEE
 * A new path here also needs a rewrite in vercel.json.
 */
export const PATHS = {
  sgpa: "/",
  choose: "/choose-semester",
  cgpa: "/overall-cgpa",
  notes: "/notes",
};

export const notesPath = (folder) =>
  (folder ? `${PATHS.notes}?folder=${encodeURIComponent(folder).replaceAll("%2F", "/")}` : PATHS.notes);

const listeners = new Set();
const notify = () => listeners.forEach((listener) => listener());
const currentUrl = () => window.location.pathname + window.location.search;

function subscribe(listener) {
  listeners.add(listener);
  window.addEventListener("popstate", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("popstate", listener);
  };
}

/** Go to a new address, starting at the top. Back and Forward keep their scroll position. */
export function navigate(to, { replace = false } = {}) {
  if (to !== currentUrl()) window.history[replace ? "replaceState" : "pushState"](null, "", to);
  window.scrollTo({ top: 0, behavior: "instant" });
  notify();
}

/** @returns {{name: "sgpa"|"choose"|"cgpa"|"notes", folder: string}} */
export function useRoute() {
  const url = useSyncExternalStore(subscribe, currentUrl);
  return useMemo(() => {
    const { pathname, searchParams } = new URL(url, window.location.origin);
    const path = pathname.replace(/\/+$/, "") || "/";
    const name = Object.keys(PATHS).find((key) => PATHS[key] === path) ?? "sgpa";
    const folder = name === "notes" ? (searchParams.get("folder") ?? "").replace(/^\/+|\/+$/g, "") : "";
    return { name, folder };
  }, [url]);
}

/** A real link that changes screen without reloading. New-tab clicks are left to the browser. */
export function Link({ to, onClick, ...props }) {
  return (
    <a
      href={to}
      onClick={(e) => {
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        onClick?.();
        navigate(to);
      }}
      {...props}
    />
  );
}
