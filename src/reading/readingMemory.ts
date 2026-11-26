export const READING_STORAGE_KEY = "pyfromzero.reading.v1";

export type ReadingMemory = { lastLessonId: string | null; openedLessonIds: readonly string[] };

export function emptyReadingMemory(): ReadingMemory {
  return { lastLessonId: null, openedLessonIds: [] };
}

function isReadingMemory(value: unknown): value is ReadingMemory {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  const isLastValid = candidate.lastLessonId === null || typeof candidate.lastLessonId === "string";
  const isOpenedValid =
    Array.isArray(candidate.openedLessonIds) && candidate.openedLessonIds.every((id) => typeof id === "string");
  return isLastValid && isOpenedValid;
}

export function parseReadingMemory(raw: string | null): ReadingMemory {
  if (raw === null) return emptyReadingMemory();
  try {
    const parsed: unknown = JSON.parse(raw);
    if (isReadingMemory(parsed)) return parsed;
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
  };
}

export function resolveContinueTarget(memory: ReadingMemory, validIds: readonly string[], firstId: string): string {
  const isLastStillValid = memory.lastLessonId !== null && validIds.includes(memory.lastLessonId);
  return isLastStillValid && memory.lastLessonId !== null ? memory.lastLessonId : firstId;
}
