"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { NavPart } from "@/content/navTree";

type ContentsTreeProps = { tree: readonly NavPart[]; onNavigate?: () => void };

export function ContentsTree({ tree, onNavigate }: ContentsTreeProps) {
  const pathname = usePathname();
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
                        aria-current={pathname === lesson.href ? "page" : undefined}
                        onClick={onNavigate}
                      >
                        <span className="contents-lesson-number">{lesson.number}</span>
                        <span>{lesson.title}</span>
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
