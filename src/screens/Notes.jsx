import { useEffect, useMemo, useRef, useState } from "react";
import paths from "../data/notes-index.json";

const REPOSITORY = "https://github.com/Arav-Arun/KJSSE-Notes";
const githubFile = (path) => `${REPOSITORY}/blob/main/${path.split("/").map(encodeURIComponent).join("/")}`;
const sortNames = (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" });
const parentOf = (path) => path.split("/").slice(0, -1).join(" / ");
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

const fileType = (name) => {
  const ext = name.includes(".") ? name.split(".").pop().trim() : "";
  return ext && ext.length <= 5 ? ext.toUpperCase() : "FILE";
};

/** Direct children of a folder: folders first, each with the number of files inside. */
function listFolder(folder) {
  const prefix = folder ? `${folder}/` : "";
  const items = new Map();
  for (const path of paths) {
    if (!path.startsWith(prefix)) continue;
    const [name, ...rest] = path.slice(prefix.length).split("/");
    const item = items.get(name) ?? { name, path: prefix + name, isFolder: rest.length > 0, count: 0 };
    item.count += 1;
    items.set(name, item);
  }
  return [...items.values()].sort((a, b) => Number(b.isFolder) - Number(a.isFolder) || sortNames(a, b));
}

function searchFolder(folder, query) {
  const prefix = folder ? `${folder}/` : "";
  const terms = query.toLowerCase().split(/\s+/);
  return paths
    .filter((path) => path.startsWith(prefix) && terms.every((term) => path.toLowerCase().includes(term)))
    .map((path) => ({ name: path.split("/").pop(), path, isFolder: false }))
    .sort(sortNames);
}

const FolderIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
    <path d="M3 5h6.5l2 2.5H21V19H3z" />
  </svg>
);

export default function Notes() {
  const [folder, setFolder] = useState("");
  const [query, setQuery] = useState("");
  const heading = useRef(null);
  const shownFolder = useRef(folder);

  const parts = folder ? folder.split("/") : [];
  const search = query.trim();
  const entries = useMemo(
    () => (search ? searchFolder(folder, search) : listFolder(folder)),
    [folder, search],
  );

  // The row that was clicked is gone once its folder opens, so hand focus to the new heading.
  useEffect(() => {
    if (shownFolder.current === folder) return;
    shownFolder.current = folder;
    heading.current?.focus();
  }, [folder]);

  const open = (path) => {
    setFolder(path);
    setQuery("");
  };

  return (
    <>
      {parts.length > 0 && (
        <nav className="crumbs" aria-label="Breadcrumb">
          <ol>
            <li><button type="button" onClick={() => open("")}>All notes</button></li>
            {parts.slice(0, -1).map((part, i) => (
              <li key={i}>
                <button type="button" onClick={() => open(parts.slice(0, i + 1).join("/"))}>{part}</button>
              </li>
            ))}
          </ol>
        </nav>
      )}

      <div className="screen-head is-notes">
        <h2 tabIndex={-1} ref={heading}>{parts.at(-1) ?? "Study notes"}</h2>
        <div className="field">
          <label htmlFor="notes-search">Search in {parts.at(-1) ?? "all notes"}</label>
          <input id="notes-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
      </div>

      <p className={search ? "note" : "sr-only"} role="status">
        {search ? plural(entries.length, "matching file") : plural(entries.length, "item")}
      </p>

      {entries.length > 0 && (
        <ul className="files">
          {entries.map((entry) => (
            <li key={entry.path}>
              {entry.isFolder ? (
                <button type="button" className="file" onClick={() => open(entry.path)}>
                  <FolderIcon />
                  <span className="file-name">{entry.name}</span>
                  <span className="file-meta">{plural(entry.count, "file")}</span>
                </button>
              ) : (
                <a className="file" href={githubFile(entry.path)} target="_blank" rel="noreferrer">
                  <span className="file-name">
                    {entry.name}
                    {search && parentOf(entry.path) && <small>{parentOf(entry.path)}</small>}
                    <span className="sr-only"> (opens on GitHub in a new tab)</span>
                  </span>
                  <span className="file-meta" aria-hidden="true">{fileType(entry.name)}</span>
                </a>
              )}
            </li>
          ))}
        </ul>
      )}
      {entries.length === 0 && (
        <p className="note">Try fewer words, or go back to All notes and search there.</p>
      )}

      <p className="note">
        Files open on GitHub, from the{" "}
        <a href={REPOSITORY} target="_blank" rel="noreferrer">
          KJSSE Notes repository<span className="sr-only"> (opens in a new tab)</span>
        </a>.
      </p>
    </>
  );
}
