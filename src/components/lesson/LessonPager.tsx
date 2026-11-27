import Link from "next/link";
import type { Lesson } from "@/content/types";

type LessonPagerProps = { previous: Lesson | null; next: Lesson | null };

export function lessonHref(lesson: Lesson): string {
  return `/part-${lesson.part}/${lesson.slug}`;
}

export function LessonPager({ previous, next }: LessonPagerProps) {
  return (
    <>
      <nav aria-label="Lesson navigation" className="lesson-pager" data-book-omit>
        {previous ? (
          <Link href={lessonHref(previous)} rel="prev" className="pager-link">
            <span className="pager-direction">Previous</span>
            <span>{previous.title}</span>
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link
            href={lessonHref(next)}
            rel="next"
            className="pager-link pager-next"
          >
            <span className="pager-direction">Next</span>
            <span>{next.title}</span>
          </Link>
        )}
      </nav>
      <p className="pager-tip" data-book-omit>Tip: use ← → to turn pages</p>
    </>
  );
}
