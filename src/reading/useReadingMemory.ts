"use client";

import { useCallback, useSyncExternalStore } from "react";
import { emptyReadingMemory, parseReadingMemory, READING_STORAGE_KEY, recordVisit, type ReadingMemory } from "./readingMemory";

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

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useReadingMemory() {
  const memory = useSyncExternalStore(subscribe, readFromStorage, () => SERVER_SNAPSHOT);
  const recordLessonVisit = useCallback((lessonId: string) => writeToStorage(recordVisit(readFromStorage(), lessonId)), []);
  return { memory, isStorageAvailable: isStorageUsable, recordVisit: recordLessonVisit };
}
