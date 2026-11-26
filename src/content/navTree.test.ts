import path from "node:path";
import { describe, expect, it } from "vitest";
import { loadBook } from "./loadBook";
import { toNavTree } from "./navTree";

const FIXTURE_BOOK = path.join(__dirname, "__fixtures__", "book");

describe("toNavTree", () => {
  it("keeps parts, sections and lessons with hrefs and drops empty sections", () => {
    const book = loadBook(FIXTURE_BOOK);

    const tree = toNavTree(book);

    expect(tree[1].sections[0].lessons.map((lesson) => lesson.href)).toEqual(["/part-1/first", "/part-1/second"]);
    expect(tree[0].sections[0].lessons[0]).toEqual({ id: "part-0/hello", title: "Hello", href: "/part-0/hello", number: 1 });
  });

  it("leaves out fixture lessons", () => {
    const book = loadBook(FIXTURE_BOOK);
    const withFixture = { ...book, lessons: book.lessons, parts: book.parts.map((part) => ({
      ...part,
      sections: part.sections.map((section) => ({ ...section, lessons: section.lessons.map((lesson) => ({ ...lesson, isFixture: lesson.slug === "second" })) })),
    })) };

    const tree = toNavTree(withFixture);

    expect(tree[1].sections[0].lessons.map((lesson) => lesson.id)).toEqual(["part-1/first"]);
  });
});
