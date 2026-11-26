import fs from "node:fs";
import path from "node:path";
import type { HighlightLanguage } from "@/components/lesson/highlight";

const IGNORED_NAMES = new Set(["__pycache__", ".DS_Store"]);
const LANGUAGE_BY_EXTENSION: Record<string, HighlightLanguage> = { ".py": "python", ".md": "markdown" };

export function resolveProjectPath(root: string, relativePath = ""): string {
  const contentRoot = path.join(process.cwd(), "content");
  const resolved = path.resolve(contentRoot, root, relativePath);
  if (!resolved.startsWith(contentRoot + path.sep)) {
    throw new Error(`Project path escapes the content folder: ${root}/${relativePath}`);
  }
  if (!fs.existsSync(resolved)) throw new Error(`Project path not found: ${resolved}`);
  return resolved;
}

export function languageFor(fileName: string): HighlightLanguage {
  return LANGUAGE_BY_EXTENSION[path.extname(fileName)] ?? "text";
}

function sortedEntries(folder: string): fs.Dirent[] {
  return fs
    .readdirSync(folder, { withFileTypes: true })
    .filter((entry) => !IGNORED_NAMES.has(entry.name))
    .sort((left, right) => left.name.localeCompare(right.name, "en"));
}

export function drawTree(folder: string, prefix = ""): string[] {
  const entries = sortedEntries(folder);
  return entries.flatMap((entry, index) => {
    const isLast = index === entries.length - 1;
    const branch = isLast ? "└── " : "├── ";
    const line = `${prefix}${branch}${entry.name}${entry.isDirectory() ? "/" : ""}`;
    if (!entry.isDirectory()) return [line];
    return [line, ...drawTree(path.join(folder, entry.name), `${prefix}${isLast ? "    " : "│   "}`)];
  });
}
