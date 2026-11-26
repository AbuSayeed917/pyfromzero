import type { Book } from "./types";

export type NavLesson = { id: string; title: string; href: string; number: number };
export type NavSection = { id: string; title: string; lessons: NavLesson[] };
export type NavPart = { number: number; title: string; sections: NavSection[] };

export function toNavTree(book: Book): NavPart[] {
  return book.parts.map((part) => ({
    number: part.number,
    title: part.title,
    sections: part.sections
      .map((section) => ({
        id: section.id,
        title: section.title,
        lessons: section.lessons
          .filter((lesson) => !lesson.isFixture)
          .map((lesson) => ({
            id: lesson.id,
            title: lesson.title,
            href: `/part-${lesson.part}/${lesson.slug}`,
            number: lesson.number,
          })),
      }))
      .filter((section) => section.lessons.length > 0),
  }));
}
