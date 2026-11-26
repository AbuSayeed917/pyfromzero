import path from "node:path";
import { describe, expect, it } from "vitest";
import { getLessonNeighbours, loadBook } from "./loadBook";

const FIXTURE_BOOK = path.join(__dirname, "__fixtures__", "book");
const FIXTURE_BAD_SECTION = path.join(__dirname, "__fixtures__", "bad-section");

describe("loadBook", () => {
  it("loads lessons in reading order with ids matching their URLs", () => {
    const book = loadBook(FIXTURE_BOOK);

    expect(book.lessons.map((lesson) => lesson.id)).toEqual(["part-0/hello", "part-1/first", "part-1/second"]);
  });

  it("reads example lessons' code, output and notes", () => {
    const book = loadBook(FIXTURE_BOOK);

    const first = book.lessons[1];

    expect(first.example).toBe('print("hi")\n');
    expect(first.output).toBe("hi\n");
    expect(first.notes).toEqual([{ from: 1, to: 1, text: "prints hi" }]);
    expect(first.intro).toBe("Intro text.");
    expect(first.number).toBe(1);
  });

  it("gives transcript lessons a session and no example", () => {
    const book = loadBook(FIXTURE_BOOK);

    const second = book.lessons[2];

    expect(second.example).toBeNull();
    expect(second.session).toContain("$ python3 hello.py");
  });

  it("groups lessons into parts and sections", () => {
    const book = loadBook(FIXTURE_BOOK);

    expect(book.parts[1].sections[0].lessons.map((lesson) => lesson.slug)).toEqual(["first", "second"]);
  });

  it("rejects a lesson that names an unknown section", () => {
    expect(() => loadBook(FIXTURE_BAD_SECTION)).toThrow(/unknown section "nowhere"/);
  });
});

describe("getLessonNeighbours", () => {
  it("links across part boundaries and stops at both ends", () => {
    const book = loadBook(FIXTURE_BOOK);

    const atStart = getLessonNeighbours(book, "part-0/hello");
    const atEnd = getLessonNeighbours(book, "part-1/second");

    expect(atStart.previous).toBeNull();
    expect(atStart.next?.id).toBe("part-1/first");
    expect(atEnd.next).toBeNull();
  });
});

describe("lesson links", () => {
  it("reads Go deeper links", () => {
    const book = loadBook(FIXTURE_BOOK);

    expect(book.lessons[1].links).toEqual([
      { title: "print()", url: "https://docs.python.org/3/library/functions.html#print", kind: "docs" },
    ]);
  });

  it("requires at least one link on example lessons", () => {
    expect(() => loadBook(path.join(__dirname, "__fixtures__", "missing-links"))).toThrow(/needs at least one link/);
  });

  it("rejects links that are not https", () => {
    expect(() => loadBook(path.join(__dirname, "__fixtures__", "http-link"))).toThrow(/must start with https:\/\//);
  });
});
