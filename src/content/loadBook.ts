import fs from "node:fs";
import path from "node:path";
import { parseNotes } from "./notes";
import type { Book, Lesson, LessonKind, LessonLink, Part, SourceFile, Term } from "./types";

type BookConfig = {
  parts: { number: number; title: string; sections: { id: string; title: string }[] }[];
};

type LessonMeta = {
  title: string;
  section: string;
  kind: LessonKind;
  nondeterministic?: boolean;
  isFixture?: boolean;
  intro?: string;
  terms: Term[];
  links?: LessonLink[];
};

const LESSON_FOLDER = /^(\d{3})-([a-z0-9-]+)$/;
const PART_FOLDER = /^part-(\d+)$/;
const MDX_HEADING = /^#{2,3}\s+(.+?)\s*$/;
// A capitalised JSX tag in MDX means a live component (diagram, project file) whose content must not be hand-edited.
const MDX_COMPONENT_TAG = /<[A-Z][A-Za-z]*[\s/>]/;
const LESSON_KINDS: readonly LessonKind[] = ["example", "transcript", "essay"];

function readJson<T>(filePath: string): T {
  const raw = fs.readFileSync(filePath, "utf8");
  try {
    return JSON.parse(raw) as T;
  } catch (error) {
    throw new Error(`${filePath} is not valid JSON: ${(error as Error).message}`);
  }
}

function readOptional(filePath: string): string | null {
  return fs.existsSync(filePath) ? fs.readFileSync(filePath, "utf8") : null;
}

function requireFile(folder: string, fileName: string, kind: LessonKind): string {
  const content = readOptional(path.join(folder, fileName));
  if (content === null) {
    throw new Error(`${folder}: a "${kind}" lesson needs ${fileName}`);
  }
  return content;
}

function readExtraFiles(folder: string): SourceFile[] {
  const filesFolder = path.join(folder, "files");
  if (!fs.existsSync(filesFolder)) return [];
  return fs
    .readdirSync(filesFolder)
    .filter((name) => name.endsWith(".py"))
    .sort()
    .map((name) => ({ name, source: fs.readFileSync(path.join(filesFolder, name), "utf8") }));
}

function extractHeadings(mdx: string): string[] {
  return mdx
    .split("\n")
    .map((line) => MDX_HEADING.exec(line)?.[1] ?? null)
    .filter((heading): heading is string => heading !== null);
}

function validateMeta(meta: LessonMeta, folder: string, sectionIds: ReadonlySet<string>): void {
  if (!meta.title) throw new Error(`${folder}: meta.json needs a title`);
  if (!LESSON_KINDS.includes(meta.kind)) throw new Error(`${folder}: unknown kind "${meta.kind}"`);
  if (!sectionIds.has(meta.section)) throw new Error(`${folder}: unknown section "${meta.section}"`);
  if (!Array.isArray(meta.terms)) throw new Error(`${folder}: meta.json needs a terms array`);
  const links = meta.links ?? [];
  const isLinkRequired = meta.kind === "example" || meta.kind === "transcript";
  if (isLinkRequired && links.length === 0) throw new Error(`${folder}: a "${meta.kind}" lesson needs at least one link`);
  for (const link of links) {
    if (!link.url.startsWith("https://")) throw new Error(`${folder}: link "${link.title}" must start with https://`);
  }
}

function loadLesson(partNumber: number, folder: string, sectionIds: ReadonlySet<string>): Lesson {
  const folderName = path.basename(folder);
  const match = LESSON_FOLDER.exec(folderName);
  if (!match) throw new Error(`${folder}: lesson folders are named NNN-slug, e.g. 001-hello`);

  const meta = readJson<LessonMeta>(path.join(folder, "meta.json"));
  validateMeta(meta, folder, sectionIds);
  const notice = requireFile(folder, "notice.mdx", meta.kind);

  const isExample = meta.kind === "example";
  const notesRaw = readOptional(path.join(folder, "notes.md"));

  return {
    id: `part-${partNumber}/${match[2]}`,
    part: partNumber,
    number: Number(match[1]),
    slug: match[2],
    title: meta.title,
    sectionId: meta.section,
    kind: meta.kind,
    isNondeterministic: meta.nondeterministic ?? false,
    isFixture: meta.isFixture ?? false,
    intro: meta.intro ?? null,
    terms: meta.terms,
    example: isExample ? requireFile(folder, "example.py", meta.kind) : null,
    files: isExample ? readExtraFiles(folder) : [],
    stdin: readOptional(path.join(folder, "stdin.txt")),
    output: isExample ? requireFile(folder, "output.txt", meta.kind) : null,
    stderr: readOptional(path.join(folder, "stderr.txt")),
    session: meta.kind === "transcript" ? requireFile(folder, "session.txt", meta.kind) : null,
    notes: notesRaw === null ? [] : parseNotes(notesRaw),
    headings: extractHeadings(notice),
    hasLiveComponents: MDX_COMPONENT_TAG.test(notice),
    links: meta.links ?? [],
  };
}

function loadPartLessons(contentRoot: string, partNumber: number, sectionIds: ReadonlySet<string>): Lesson[] {
  const partFolder = path.join(contentRoot, `part-${partNumber}`);
  if (!fs.existsSync(partFolder)) return [];

  const lessons = fs
    .readdirSync(partFolder, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort()
    .map((name) => loadLesson(partNumber, path.join(partFolder, name), sectionIds));

  const seenSlugs = new Set<string>();
  for (const lesson of lessons) {
    if (seenSlugs.has(lesson.slug)) throw new Error(`part-${partNumber}: duplicate lesson slug "${lesson.slug}"`);
    seenSlugs.add(lesson.slug);
  }
  return lessons;
}

function findStrayPartFolders(contentRoot: string, partNumbers: ReadonlySet<number>): string[] {
  return fs
    .readdirSync(contentRoot)
    .filter((name) => {
      const match = PART_FOLDER.exec(name);
      return match !== null && !partNumbers.has(Number(match[1]));
    });
}

export function loadBook(contentRoot: string): Book {
  const config = readJson<BookConfig>(path.join(contentRoot, "book.json"));
  const strayFolders = findStrayPartFolders(contentRoot, new Set(config.parts.map((part) => part.number)));
  if (strayFolders.length > 0) {
    throw new Error(`book.json has no entry for: ${strayFolders.join(", ")}`);
  }

  const parts: Part[] = config.parts.map((partConfig) => {
    const sectionIds = new Set(partConfig.sections.map((section) => section.id));
    const partLessons = loadPartLessons(contentRoot, partConfig.number, sectionIds);
    return {
      number: partConfig.number,
      title: partConfig.title,
      sections: partConfig.sections.map((section) => ({
        id: section.id,
        title: section.title,
        lessons: partLessons.filter((lesson) => lesson.sectionId === section.id),
      })),
    };
  });

  const lessons = parts.flatMap((part) => part.sections.flatMap((section) => section.lessons));
  return { parts, lessons };
}

export function getLessonNeighbours(book: Book, id: string): { previous: Lesson | null; next: Lesson | null } {
  const index = book.lessons.findIndex((lesson) => lesson.id === id);
  if (index === -1) throw new Error(`Unknown lesson: ${id}`);
  return {
    previous: book.lessons[index - 1] ?? null,
    next: book.lessons[index + 1] ?? null,
  };
}
