import { describe, expect, it } from "vitest";
import { rankSearchResults, type SearchEntry } from "./rank";

const ENTRIES: SearchEntry[] = [
  { lessonId: "a", url: "/part-1/a", title: "Reading a traceback", terms: ["print"], headings: [] },
  { lessonId: "b", url: "/part-1/b", title: "Printing a string literal", terms: ["String literal", "String"], headings: ["Line notes"] },
  { lessonId: "c", url: "/part-1/c", title: "Comments", terms: ["Comment"], headings: ["Why print a blank line"] },
];

describe("rankSearchResults", () => {
  it("puts a title match above term and heading matches", () => {
    const results = rankSearchResults(ENTRIES, "print");

    expect(results.map((entry) => entry.lessonId)).toEqual(["b", "a", "c"]);
  });

  it("requires every query word to match", () => {
    const results = rankSearchResults(ENTRIES, "string literal");

    expect(results.map((entry) => entry.lessonId)).toEqual(["b"]);
  });

  it("ignores punctuation in the query", () => {
    expect(rankSearchResults(ENTRIES, "print(")).toEqual(rankSearchResults(ENTRIES, "print"));
  });

  it("does not throw on backslashes", () => {
    expect(() => rankSearchResults(ENTRIES, "\\n")).not.toThrow();
  });

  it("returns nothing for an empty or whitespace query", () => {
    expect(rankSearchResults(ENTRIES, "   ")).toEqual([]);
  });

  it("returns nothing when no entry matches", () => {
    expect(rankSearchResults(ENTRIES, "zzz")).toEqual([]);
  });

  it("caps the number of results", () => {
    expect(rankSearchResults(ENTRIES, "i", 2)).toHaveLength(2);
  });
});
