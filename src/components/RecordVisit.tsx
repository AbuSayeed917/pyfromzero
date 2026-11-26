"use client";

import { useEffect } from "react";
import { useReadingMemory } from "@/reading/useReadingMemory";

type RecordVisitProps = { lessonId: string };

export function RecordVisit({ lessonId }: RecordVisitProps) {
  const { recordVisit } = useReadingMemory();
  useEffect(() => recordVisit(lessonId), [lessonId, recordVisit]);
  return null;
}
