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

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getServerSnapshot(): Library {
  return SERVER_SNAPSHOT;
}

export function useLibrary() {
  const library = useSyncExternalStore(subscribe, readFromStorage, getServerSnapshot);
  const update = useCallback((change: (current: Library) => Library) => writeToStorage(change(readFromStorage())), []);
  return { library, isStorageAvailable: isStorageUsable, update };
}
