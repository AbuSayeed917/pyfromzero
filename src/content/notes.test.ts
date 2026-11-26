import { describe, expect, it } from "vitest";
import { parseNotes } from "./notes";

describe("parseNotes", () => {
  it("reads single lines, ranges and indented continuations", () => {
    const raw = "1: a\n2-3: b\n  more";

    const notes = parseNotes(raw);

    expect(notes).toEqual([
      { from: 1, to: 1, text: "a" },
      { from: 2, to: 3, text: "b more" },
    ]);
  });

  it("rejects a line without a line number", () => {
    expect(() => parseNotes("x: bad")).toThrow(/notes.md line 1/);
  });

  it("rejects a range that runs backwards", () => {
    expect(() => parseNotes("3-2: x")).toThrow(/runs backwards/);
  });
});
