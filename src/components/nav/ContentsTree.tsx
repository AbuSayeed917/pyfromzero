"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { NavPart } from "@/content/navTree";
import { useLibrary } from "@/library/useLibrary";
import { useReadingMemory } from "@/reading/useReadingMemory";

function withoutTrailingSlash(path: string): string {
  return path.length > 1 ? path.replace(/\/+$/, "") : path;
}

type ContentsTreeProps = { tree: readonly NavPart[]; onNavigate?: () => void };

export function ContentsTree({ tree, onNavigate }: ContentsTreeProps) {
  const currentPath = withoutTrailingSlash(usePathname());
  const { memory } = useReadingMemory();
  const { library } = useLibrary();
  return (
    <ol className="contents-tree">
      {tree.map((part) => (
        <li key={part.number} className="contents-part">
          <p className="contents-part-title">
            Part {part.number}: {part.title}
          </p>
          <ol>
            {part.sections.map((section) => (
              <li key={section.id} className="contents-section">
                {part.sections.length > 1 && <p className="contents-section-title">{section.title}</p>}
                <ol>
                  {section.lessons.map((lesson) => (
                    <li key={lesson.id} data-lesson-id={lesson.id} className="contents-lesson">
                      <Link
                        href={lesson.href}
                        aria-current={currentPath === lesson.href ? "page" : undefined}
                        onClick={onNavigate}
                      >
                        <span className="contents-lesson-number">{lesson.number}</span>
                        <span>{lesson.title}</span>
                        {library.bookmarks.includes(lesson.id) && (
                          <span className="contents-bookmarked">
                            <span aria-hidden="true">★</span>
                            <span className="visually-hidden"> (bookmarked)</span>
                          </span>
                        )}
                        {memory.openedLessonIds.includes(lesson.id) && (
                          <span className="contents-opened">
                            <span aria-hidden="true">✓</span>
                            <span className="visually-hidden"> (opened)</span>
                          </span>
                        )}
                      </Link>
                    </li>
                  ))}
                </ol>
              </li>
            ))}
          </ol>
        </li>
      ))}
    </ol>
  );
}
