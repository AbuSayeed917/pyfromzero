"use client";

import { useCallback, useSyncExternalStore } from "react";
import { emptyReadingMemory, parseReadingMemory, READING_STORAGE_KEY, recordPage, recordVisit, type ReadingMemory } from "./readingMemory";

const SERVER_SNAPSHOT = emptyReadingMemory();
const listeners = new Set<() => void>();
let cachedMemory: ReadingMemory | null = null;
let isStorageUsable = true;

function readFromStorage(): ReadingMemory {
  if (cachedMemory !== null) return cachedMemory;
  try {
    cachedMemory = parseReadingMemory(window.localStorage.getItem(READING_STORAGE_KEY));
  } catch (error) {
    console.warn("Reading memory unavailable: browser storage is blocked", error);
    isStorageUsable = false;
    cachedMemory = emptyReadingMemory();
  }
  return cachedMemory;
}

function writeToStorage(memory: ReadingMemory): void {
  cachedMemory = memory;
  if (isStorageUsable) {
    try {
      window.localStorage.setItem(READING_STORAGE_KEY, JSON.stringify(memory));
    } catch (error) {
      console.warn("Could not save reading memory", error);
      isStorageUsable = false;
    }
  }
  listeners.forEach((listener) => listener());
}

// Another tab may have changed storage since this tab cached it; drop the cache so the next read sees that change.
function handleStorageEvent(event: StorageEvent): void {
  if (event.key !== READING_STORAGE_KEY && event.key !== null) return;
  cachedMemory = null;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  if (listeners.size === 0) window.addEventListener("storage", handleStorageEvent);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", handleStorageEvent);
  };
}

function readLatest(): ReadingMemory {
  cachedMemory = null;
  return readFromStorage();
}

export function useReadingMemory() {
  const memory = useSyncExternalStore(subscribe, readFromStorage, () => SERVER_SNAPSHOT);
  const recordLessonVisit = useCallback((lessonId: string) => writeToStorage(recordVisit(readLatest(), lessonId)), []);
  const recordLessonPage = useCallback(
    (lessonId: string, page: number) => writeToStorage(recordPage(readLatest(), lessonId, page)),
    [],
  );
  return { memory, isStorageAvailable: isStorageUsable, recordVisit: recordLessonVisit, recordPage: recordLessonPage };
}
