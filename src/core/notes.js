import paths from "../data/notes-index.json";

export { paths };

export const folderExists = (folder) => !folder || paths.some((path) => path.startsWith(`${folder}/`));
