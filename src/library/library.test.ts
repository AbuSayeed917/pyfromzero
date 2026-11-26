import { afterEach, describe, expect, it, vi } from "vitest";
import {
  addNote,
  deleteNote,
  emptyLibrary,
  mergeLibraries,
  parseLibrary,
  resetLessonEdits,
  saveEdit,
  toggleBookmark,
  updateNote,
  validateLibraryJson,
  type Library,
  type Note,
} from "./library";

afterEach(() => vi.restoreAllMocks());

const NOTE: Note = { id: "n1", lessonId: "part-1/a", quote: "print", text: "remember this", createdAt: "2026-11-26T10:00:00.000Z" };

describe("bookmarks", () => {
  it("toggling twice leaves no bookmark", () => {
    const library = emptyLibrary();

    const result = toggleBookmark(toggleBookmark(library, "part-1/a"), "part-1/a");

    expect(result.bookmarks).toEqual([]);
  });

  it("toggling adds the lesson without mutating the input", () => {
    const library = emptyLibrary();

    const result = toggleBookmark(library, "part-1/a");

    expect(result.bookmarks).toEqual(["part-1/a"]);
    expect(library.bookmarks).toEqual([]);
  });
});

describe("notes", () => {
  it("adds, updates and deletes a note immutably", () => {
    const library = emptyLibrary();

    const added = addNote(library, NOTE);
    const updated = updateNote(added, "n1", "changed");
    const deleted = deleteNote(updated, "n1");

    expect(library.notes).toEqual([]);
    expect(added.notes[0].text).toBe("remember this");
    expect(updated.notes[0].text).toBe("changed");
    expect(deleted.notes).toEqual([]);
  });
});

describe("edits", () => {
  it("saves blocks per lesson and resets only one lesson", () => {
    const library = saveEdit(saveEdit(emptyLibrary(), "part-1/a", "notice", "<p>mine</p>"), "part-1/b", "intro", "<p>b</p>");

    const result = resetLessonEdits(library, "part-1/a");

    expect(result.edits).toEqual({ "part-1/b": { intro: "<p>b</p>" } });
    expect(library.edits["part-1/a"]).toEqual({ notice: "<p>mine</p>" });
  });
});

describe("parseLibrary", () => {
  it("returns an empty library and warns for the wrong shape", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    const library = parseLibrary('{"bookmarks":3}');

    expect(library).toEqual(emptyLibrary());
    expect(warn).toHaveBeenCalled();
  });

  it("returns an empty library when nothing is stored", () => {
    expect(parseLibrary(null)).toEqual(emptyLibrary());
  });
});

describe("validateLibraryJson", () => {
  it("rejects a file that is not a library", () => {
    expect(() => validateLibraryJson("[]")).toThrow(/Not a pyfromzero library file/);
  });

  it("rejects invalid JSON", () => {
    expect(() => validateLibraryJson("{oops")).toThrow(/Not a pyfromzero library file/);
  });

  it("accepts a valid library", () => {
    const library: Library = { bookmarks: ["part-1/a"], notes: [NOTE], edits: {} };

    expect(validateLibraryJson(JSON.stringify(library))).toEqual(library);
  });
});

describe("mergeLibraries", () => {
  it("adds new bookmarks and notes once and lets imported edits win", () => {
    const current: Library = { bookmarks: ["part-1/a"], notes: [NOTE], edits: { "part-1/a": { notice: "old" } } };
    const imported: Library = {
      bookmarks: ["part-1/a", "part-1/b"],
      notes: [NOTE, { ...NOTE, id: "n2" }],
      edits: { "part-1/a": { notice: "new" }, "part-1/c": { intro: "c" } },
    };

    const { library, summary } = mergeLibraries(current, imported);

    expect(library.bookmarks).toEqual(["part-1/a", "part-1/b"]);
    expect(library.notes.map((note) => note.id)).toEqual(["n1", "n2"]);
    expect(library.edits["part-1/a"]).toEqual({ notice: "new" });
    expect(summary).toEqual({ bookmarksAdded: 1, notesAdded: 1, lessonsEdited: 2 });
  });
});

describe("validateLibraryJson rejects ids that are not lesson ids", () => {
  it("rejects a bookmark named after a built-in object property", () => {
    const raw = JSON.stringify({ bookmarks: ["constructor"], notes: [], edits: {} });

    expect(() => validateLibraryJson(raw)).toThrow(/Not a pyfromzero library file: .*lesson id/);
  });

  it("rejects a note whose lesson id is toString", () => {
    const raw = JSON.stringify({ bookmarks: [], notes: [{ ...NOTE, lessonId: "toString" }], edits: {} });

    expect(() => validateLibraryJson(raw)).toThrow(/lesson id/);
  });

  it("rejects edits keyed by __proto__ or with odd block ids", () => {
    const protoKey = '{"bookmarks":[],"notes":[],"edits":{"__proto__":{"notice":"x"}}}';
    const oddBlock = JSON.stringify({ bookmarks: [], notes: [], edits: { "part-1/a": { "<b>": "x" } } });

    expect(() => validateLibraryJson(protoKey)).toThrow(/lesson id/);
    expect(() => validateLibraryJson(oddBlock)).toThrow(/block id/);
  });
});
