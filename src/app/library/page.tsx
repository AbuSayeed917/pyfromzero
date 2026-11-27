import type { Metadata } from "next";
import { getBook, getPublishedLessons } from "@/content/book";
import { LibraryView } from "@/components/reader/LibraryView";

export const metadata: Metadata = { title: "My library · pyfromzero", robots: { index: false } };

export default function LibraryPage() {
  const lessons = Object.fromEntries(
    getPublishedLessons(getBook()).map((lesson) => [
      lesson.id,
      { title: lesson.title, href: `/part-${lesson.part}/${lesson.slug}` },
    ]),
  );
  return (
    <div className="page paper-sheet">
      <h1>My library</h1>
      <p className="page-lead">Your bookmarks, notes and edited lessons. They are stored only in this browser.</p>
      <LibraryView lessons={lessons} />
    </div>
  );
}
