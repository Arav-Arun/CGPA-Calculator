import { writeFile } from "node:fs/promises";

const response = await fetch("https://api.github.com/repos/Arav-Arun/KJSSE-Notes/git/trees/main?recursive=1", {
  headers: { "User-Agent": "kjsse-study-hub" },
});
if (!response.ok) throw new Error(`GitHub returned ${response.status}`);
const tree = await response.json();
if (tree.truncated || !Array.isArray(tree.tree)) throw new Error("GitHub returned an incomplete tree");
const paths = tree.tree.filter(({ type, path }) => type === "blob" && !path.startsWith(".") && path !== "README.md").map(({ path }) => path);
await writeFile(new URL("../src/data/notes-index.json", import.meta.url), JSON.stringify(paths));
console.log(`Indexed ${paths.length} files.`);
