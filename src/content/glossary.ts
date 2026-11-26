import type { Book, GlossaryEntry } from "./types";

export function buildGlossary(book: Book): GlossaryEntry[] {
  const entriesByKey = new Map<string, GlossaryEntry>();

  for (const lesson of book.lessons) {
    for (const term of lesson.terms) {
      const key = term.term.toLowerCase();
      const existing = entriesByKey.get(key);
      if (existing) {
        throw new Error(`Term "${term.term}" is defined in both ${existing.lessonId} and ${lesson.id}`);
      }
      entriesByKey.set(key, { ...term, lessonId: lesson.id, lessonTitle: lesson.title });
    }
  }

  return [...entriesByKey.values()].sort((left, right) =>
    left.term.localeCompare(right.term, "en", { sensitivity: "base" }),
  );
}
