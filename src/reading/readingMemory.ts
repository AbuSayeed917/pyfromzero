export const READING_STORAGE_KEY = "pyfromzero.reading.v1";

export type ReadingMemory = { lastLessonId: string | null; openedLessonIds: readonly string[]; lastPage: number | null };

export function emptyReadingMemory(): ReadingMemory {
  return { lastLessonId: null, openedLessonIds: [], lastPage: null };
}

function isReadingMemory(value: unknown): value is ReadingMemory {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  const isLastValid = candidate.lastLessonId === null || typeof candidate.lastLessonId === "string";
  const isOpenedValid =
    Array.isArray(candidate.openedLessonIds) && candidate.openedLessonIds.every((id) => typeof id === "string");
  const isPageValid = candidate.lastPage === undefined || candidate.lastPage === null || typeof candidate.lastPage === "number";
  return isLastValid && isOpenedValid && isPageValid;
}

export function parseReadingMemory(raw: string | null): ReadingMemory {
  if (raw === null) return emptyReadingMemory();
  try {
    const parsed: unknown = JSON.parse(raw);
    // Memory saved before pages existed has no lastPage; treat it as "page unknown".
    if (isReadingMemory(parsed)) return { ...parsed, lastPage: parsed.lastPage ?? null };
    console.warn(`Ignoring ${READING_STORAGE_KEY}: unexpected shape`);
  } catch (error) {
    console.warn(`Ignoring ${READING_STORAGE_KEY}: not valid JSON`, error);
  }
  return emptyReadingMemory();
}

export function recordVisit(memory: ReadingMemory, lessonId: string): ReadingMemory {
  const isAlreadyOpened = memory.openedLessonIds.includes(lessonId);
  return {
    lastLessonId: lessonId,
    openedLessonIds: isAlreadyOpened ? memory.openedLessonIds : [...memory.openedLessonIds, lessonId],
    lastPage: memory.lastLessonId === lessonId ? memory.lastPage : null,
  };
}

export function recordPage(memory: ReadingMemory, lessonId: string, page: number): ReadingMemory {
  return { ...recordVisit(memory, lessonId), lastPage: page };
}

export function resolveContinueTarget(memory: ReadingMemory, validIds: readonly string[], firstId: string): string {
  const isLastStillValid = memory.lastLessonId !== null && validIds.includes(memory.lastLessonId);
  return isLastStillValid && memory.lastLessonId !== null ? memory.lastLessonId : firstId;
}
