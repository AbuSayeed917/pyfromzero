import path from "node:path";
import { describe, expect, it } from "vitest";
import { loadBook } from "@/content/loadBook";
import { buildSearchIndex } from "./buildIndex";

const FIXTURE_BOOK = path.join(__dirname, "..", "content", "__fixtures__", "book");

describe("buildSearchIndex", () => {
  it("indexes titles, terms and notice headings with lesson URLs", () => {
    const book = loadBook(FIXTURE_BOOK);

    const index = buildSearchIndex(book);

    expect(index.find((entry) => entry.lessonId === "part-1/first")).toEqual({
      lessonId: "part-1/first",
      url: "/part-1/first",
      title: "First",
      terms: ["Script"],
      headings: ["First heading"],
    });
  });
});
