"use client";

import Link from "next/link";
import { resolveContinueTarget } from "@/reading/readingMemory";
import { useReadingMemory } from "@/reading/useReadingMemory";

type ContinueReadingProps = {
  lessons: readonly { id: string; title: string; href: string }[];
};

export function ContinueReading({ lessons }: ContinueReadingProps) {
  const { memory } = useReadingMemory();
  const firstLesson = lessons[0];
  if (memory.lastLessonId === null || !firstLesson) return null;

  const targetId = resolveContinueTarget(memory, lessons.map((lesson) => lesson.id), firstLesson.id);
  const target = lessons.find((lesson) => lesson.id === targetId) ?? firstLesson;
  const isSamePlace = target.id === memory.lastLessonId && memory.lastPage !== null;
  const href = isSamePlace ? `${target.href}/#page-${memory.lastPage}` : target.href;
  return (
    <Link href={href} className="button-secondary">
      Continue reading: {target.title}
    </Link>
  );
}
