export const LIBRARY_STORAGE_KEY = "pyfromzero.library.v1";

// Ids are checked against these shapes so names like "__proto__" or "toString" can never become object keys.
const LESSON_ID = /^part-\d+\/[a-z0-9-]+$/;
const BLOCK_ID = /^[a-z0-9-]+$/;

export type Note = { id: string; lessonId: string; quote: string; text: string; createdAt: string };

export type LessonEdits = Readonly<Record<string, string>>;

export type Library = {
  bookmarks: readonly string[];
  notes: readonly Note[];
  edits: Readonly<Record<string, LessonEdits>>;
};

export type MergeSummary = { bookmarksAdded: number; notesAdded: number; lessonsEdited: number };

export function emptyLibrary(): Library {
  return { bookmarks: [], notes: [], edits: {} };
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isNote(value: unknown): value is Note {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return ["id", "lessonId", "quote", "text", "createdAt"].every((key) => typeof candidate[key] === "string");
}

function isEdits(value: unknown): value is Record<string, LessonEdits> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  return Object.values(value).every((blocks) => {
    if (typeof blocks !== "object" || blocks === null || Array.isArray(blocks)) return false;
    return Object.values(blocks).every((html) => typeof html === "string");
  });
}

function describeShapeProblem(value: unknown): string | null {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return "expected an object";
  const candidate = value as Record<string, unknown>;
  if (!isStringArray(candidate.bookmarks)) return "bookmarks must be a list of lesson ids";
  if (!Array.isArray(candidate.notes) || !candidate.notes.every(isNote)) return "notes are malformed";
  if (!isEdits(candidate.edits)) return "edits are malformed";
  const lessonIds = [
    ...candidate.bookmarks,
    ...(candidate.notes as Note[]).map((note) => note.lessonId),
    ...Object.keys(candidate.edits),
  ];
  const badLessonId = lessonIds.find((id) => !LESSON_ID.test(id));
  if (badLessonId !== undefined) return `"${badLessonId}" is not a lesson id`;
  const blockIds = Object.values(candidate.edits).flatMap((blocks) => Object.keys(blocks));
  const badBlockId = blockIds.find((id) => !BLOCK_ID.test(id));
  if (badBlockId !== undefined) return `"${badBlockId}" is not a block id`;
  return null;
}

export function validateLibraryJson(raw: string): Library {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    throw new Error(`Not a pyfromzero library file: not valid JSON (${(error as Error).message})`);
  }
  const problem = describeShapeProblem(parsed);
  if (problem !== null) throw new Error(`Not a pyfromzero library file: ${problem}`);
  const library = parsed as Library;
  return { bookmarks: library.bookmarks, notes: library.notes, edits: library.edits };
}

export function parseLibrary(raw: string | null): Library {
  if (raw === null) return emptyLibrary();
  try {
    return validateLibraryJson(raw);
  } catch (error) {
    console.warn(`Ignoring ${LIBRARY_STORAGE_KEY}`, error);
    return emptyLibrary();
  }
}

export function toggleBookmark(library: Library, lessonId: string): Library {
  const isBookmarked = library.bookmarks.includes(lessonId);
  return {
    ...library,
    bookmarks: isBookmarked ? library.bookmarks.filter((id) => id !== lessonId) : [...library.bookmarks, lessonId],
  };
}

export function addNote(library: Library, note: Note): Library {
  return { ...library, notes: [...library.notes, note] };
}

export function updateNote(library: Library, noteId: string, text: string): Library {
  return { ...library, notes: library.notes.map((note) => (note.id === noteId ? { ...note, text } : note)) };
}

export function deleteNote(library: Library, noteId: string): Library {
  return { ...library, notes: library.notes.filter((note) => note.id !== noteId) };
}

export function saveEdit(library: Library, lessonId: string, blockId: string, html: string): Library {
  const lessonEdits = library.edits[lessonId] ?? {};
  return { ...library, edits: { ...library.edits, [lessonId]: { ...lessonEdits, [blockId]: html } } };
}

export function resetLessonEdits(library: Library, lessonId: string): Library {
  const remainingEdits = Object.fromEntries(Object.entries(library.edits).filter(([id]) => id !== lessonId));
  return { ...library, edits: remainingEdits };
}

export function mergeLibraries(current: Library, imported: Library): { library: Library; summary: MergeSummary } {
  const newBookmarks = imported.bookmarks.filter((id) => !current.bookmarks.includes(id));
  const knownNoteIds = new Set(current.notes.map((note) => note.id));
  const newNotes = imported.notes.filter((note) => !knownNoteIds.has(note.id));
  const mergedEdits = Object.fromEntries([
    ...Object.entries(current.edits),
    ...Object.entries(imported.edits).map(([lessonId, blocks]) => [
      lessonId,
      { ...(Object.hasOwn(current.edits, lessonId) ? current.edits[lessonId] : {}), ...blocks },
    ]),
  ]);
  return {
    library: {
      bookmarks: [...current.bookmarks, ...newBookmarks],
      notes: [...current.notes, ...newNotes],
      edits: mergedEdits,
    },
    summary: {
      bookmarksAdded: newBookmarks.length,
      notesAdded: newNotes.length,
      lessonsEdited: Object.keys(imported.edits).length,
    },
  };
}
