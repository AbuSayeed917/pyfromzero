import { afterEach, describe, expect, it, vi } from "vitest";
import { emptyReadingMemory, parseReadingMemory, recordVisit, resolveContinueTarget } from "./readingMemory";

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
    const stored = { lastLessonId: "part-0/a", openedLessonIds: ["part-0/a"] };

    expect(parseReadingMemory(JSON.stringify(stored))).toEqual(stored);
  });
});

describe("recordVisit", () => {
  it("sets the last lesson and records each lesson once without mutating", () => {
    const original = emptyReadingMemory();

    const once = recordVisit(original, "part-1/x");
    const twice = recordVisit(once, "part-1/x");

    expect(twice).toEqual({ lastLessonId: "part-1/x", openedLessonIds: ["part-1/x"] });
    expect(original).toEqual(emptyReadingMemory());
  });
});

describe("resolveContinueTarget", () => {
  it("falls back to the first lesson when the remembered one no longer exists", () => {
    const memory = { lastLessonId: "part-1/old-slug", openedLessonIds: [] };

    expect(resolveContinueTarget(memory, ["part-0/a"], "part-0/a")).toBe("part-0/a");
  });

  it("returns the remembered lesson when it exists", () => {
    const memory = { lastLessonId: "part-0/b", openedLessonIds: [] };

    expect(resolveContinueTarget(memory, ["part-0/a", "part-0/b"], "part-0/a")).toBe("part-0/b");
  });
});
