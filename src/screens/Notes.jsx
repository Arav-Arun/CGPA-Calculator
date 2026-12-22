import { useMemo, useState } from "react";
import { Link, notesPath } from "../app/router.jsx";
import { folderExists, paths } from "../core/notes.js";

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

const BackIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M20 12H4m7-7-7 7 7 7" />
  </svg>
);

export default function Notes({ folder }) {
  const [query, setQuery] = useState("");

  const parts = folder ? folder.split("/") : [];
  const search = query.trim();
  const entries = useMemo(
    () => (search ? searchFolder(folder, search) : listFolder(folder)),
    [folder, search],
  );

  if (!folderExists(folder)) {
    return (
      <>
        <h2 tabIndex={-1}>Folder not found</h2>
        <p className="note">It may have been moved or renamed. <Link to={notesPath("")}>See all notes</Link></p>
      </>
    );
  }

  return (
    <>
      <div className="screen-head is-notes">
        <div className="folder-head">
          {parts.length > 0 && (
            <Link className="button is-back" to={notesPath(parts.slice(0, -1).join("/"))}
              aria-label={`Back to ${parts.at(-2) ?? "all notes"}`}>
              <BackIcon />
            </Link>
          )}
          <div>
            {parts.length > 0 && (
              <nav className="crumbs" aria-label="Breadcrumb">
                <ol>
                  <li><Link to={notesPath("")}>All notes</Link></li>
                  {parts.slice(0, -1).map((part, i) => (
                    <li key={i}><Link to={notesPath(parts.slice(0, i + 1).join("/"))}>{part}</Link></li>
                  ))}
                </ol>
              </nav>
            )}
            <h2 tabIndex={-1}>{parts.at(-1) ?? "Study notes"}</h2>
          </div>
        </div>
        <div className="field">
          <label className="sr-only" htmlFor="notes-search">Search in {parts.at(-1) ?? "all notes"}</label>
          <input id="notes-search" type="search" placeholder={`Search in ${parts.at(-1) ?? "all notes"}`}
            value={query} onChange={(e) => setQuery(e.target.value)} />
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
                <Link className="file" to={notesPath(entry.path)}>
                  <FolderIcon />
                  <span className="file-name">{entry.name}</span>
                  <span className="file-meta">{plural(entry.count, "file")}</span>
                </Link>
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
    </>
  );
}
