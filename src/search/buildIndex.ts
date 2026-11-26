import type { Book } from "@/content/types";
import type { SearchEntry } from "./rank";

export function buildSearchIndex(book: Book): SearchEntry[] {
  return book.lessons
    .filter((lesson) => !lesson.isFixture)
    .map((lesson) => ({
      lessonId: lesson.id,
      url: `/part-${lesson.part}/${lesson.slug}`,
      title: lesson.title,
      terms: lesson.terms.map((term) => term.term),
      headings: [...lesson.headings],
    }));
}
