import path from "node:path";
import { loadBook } from "./loadBook";
import type { Book } from "./types";

let cachedBook: Book | null = null;

export function getBook(): Book {
  if (cachedBook === null) {
    cachedBook = loadBook(path.join(process.cwd(), "content"));
  }
  return cachedBook;
}

export function getPublishedLessons(book: Book) {
  return book.lessons.filter((lesson) => !lesson.isFixture);
}
