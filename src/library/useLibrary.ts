"use client";

import { useCallback, useSyncExternalStore } from "react";
import { emptyLibrary, LIBRARY_STORAGE_KEY, parseLibrary, type Library } from "./library";

const SERVER_SNAPSHOT = emptyLibrary();
const listeners = new Set<() => void>();
let cachedLibrary: Library | null = null;
let isStorageUsable = true;

function readFromStorage(): Library {
  if (cachedLibrary !== null) return cachedLibrary;
  try {
    cachedLibrary = parseLibrary(window.localStorage.getItem(LIBRARY_STORAGE_KEY));
  } catch (error) {
    console.warn("Library unavailable: browser storage is blocked", error);
    isStorageUsable = false;
    cachedLibrary = emptyLibrary();
  }
  return cachedLibrary;
}

function writeToStorage(library: Library): void {
  cachedLibrary = library;
  if (isStorageUsable) {
    try {
      window.localStorage.setItem(LIBRARY_STORAGE_KEY, JSON.stringify(library));
    } catch (error) {
      console.warn("Could not save the library", error);
      isStorageUsable = false;
    }
  }
  listeners.forEach((listener) => listener());
}

// Another tab may have changed storage since this tab cached it; drop the cache so the next read sees that change.
function handleStorageEvent(event: StorageEvent): void {
  if (event.key !== LIBRARY_STORAGE_KEY && event.key !== null) return;
  cachedLibrary = null;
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

function readLatest(): Library {
  cachedLibrary = null;
  return readFromStorage();
}

function getServerSnapshot(): Library {
  return SERVER_SNAPSHOT;
}

export function useLibrary() {
  const library = useSyncExternalStore(subscribe, readFromStorage, getServerSnapshot);
  const update = useCallback((change: (current: Library) => Library) => writeToStorage(change(readLatest())), []);
  return { library, isStorageAvailable: isStorageUsable, update };
}
