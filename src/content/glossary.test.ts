import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildGlossary } from "./glossary";
import { loadBook } from "./loadBook";
import type { Book } from "./types";

const FIXTURE_BOOK = path.join(__dirname, "__fixtures__", "book");

describe("buildGlossary", () => {
  it("lists every term A–Z with the lesson that defines it", () => {
    const book = loadBook(FIXTURE_BOOK);

    const glossary = buildGlossary(book);

    expect(glossary.map((entry) => [entry.term, entry.lessonId])).toEqual([
      ["Program", "part-0/hello"],
      ["Script", "part-1/first"],
    ]);
  });

  it("rejects a term defined in two lessons, ignoring case", () => {
    const book = loadBook(FIXTURE_BOOK);
    const [hello, first, ...rest] = book.lessons;
    const duplicated: Book = {
      ...book,
      lessons: [hello, { ...first, terms: [...first.terms, { term: "program", definition: "Again." }] }, ...rest],
    };

    expect(() => buildGlossary(duplicated)).toThrow(/Term "program" is defined in both part-0\/hello and part-1\/first/);
  });
});
