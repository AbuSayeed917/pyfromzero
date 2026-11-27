import { afterEach, describe, expect, it, vi } from "vitest";
import { emptyReadingMemory, parseReadingMemory, recordPage, recordVisit, resolveContinueTarget } from "./readingMemory";

afterEach(() => vi.restoreAllMocks());

describe("parseReadingMemory", () => {
  it("returns empty memory for nothing stored", () => {
    expect(parseReadingMemory(null)).toEqual(emptyReadingMemory());
  });

  it("returns empty memory and warns for data of the wrong shape", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    const memory = parseReadingMemory('{"lastLessonId":5}');

    expect(memory).toEqual(emptyReadingMemory());
    expect(warn).toHaveBeenCalled();
  });

  it("round-trips valid memory", () => {
    const stored = { lastLessonId: "part-0/a", openedLessonIds: ["part-0/a"], lastPage: 3 };

    expect(parseReadingMemory(JSON.stringify(stored))).toEqual(stored);
  });
});

describe("recordVisit", () => {
  it("sets the last lesson and records each lesson once without mutating", () => {
    const original = emptyReadingMemory();

    const once = recordVisit(original, "part-1/x");
    const twice = recordVisit(once, "part-1/x");

    expect(twice).toEqual({ lastLessonId: "part-1/x", openedLessonIds: ["part-1/x"], lastPage: null });
    expect(original).toEqual(emptyReadingMemory());
  });
});

describe("resolveContinueTarget", () => {
  it("falls back to the first lesson when the remembered one no longer exists", () => {
    const memory = { lastLessonId: "part-1/old-slug", openedLessonIds: [], lastPage: null };

    expect(resolveContinueTarget(memory, ["part-0/a"], "part-0/a")).toBe("part-0/a");
  });

  it("returns the remembered lesson when it exists", () => {
    const memory = { lastLessonId: "part-0/b", openedLessonIds: [], lastPage: null };

    expect(resolveContinueTarget(memory, ["part-0/a", "part-0/b"], "part-0/a")).toBe("part-0/b");
  });
});

describe("remembering the page", () => {
  it("reads older stored memory that has no page as page unknown", () => {
    const memory = parseReadingMemory(JSON.stringify({ lastLessonId: "part-0/a", openedLessonIds: ["part-0/a"] }));

    expect(memory.lastPage).toBeNull();
  });

  it("records the page without changing the original", () => {
    const original = recordVisit(emptyReadingMemory(), "part-1/x");

    const updated = recordPage(original, "part-1/x", 4);

    expect(updated.lastPage).toBe(4);
    expect(original.lastPage).toBeNull();
  });

  it("forgets the page when a different lesson is opened", () => {
    const onPage = recordPage(recordVisit(emptyReadingMemory(), "part-1/x"), "part-1/x", 4);

    const elsewhere = recordVisit(onPage, "part-1/y");

    expect(elsewhere.lastPage).toBeNull();
  });
});
