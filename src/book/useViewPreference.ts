"use client";

import { useCallback, useSyncExternalStore } from "react";
import { readViewPreference, saveViewPreference, type BookView } from "./viewPreference";

const listeners = new Set<() => void>();
let cachedView: BookView | null = null;

function getSnapshot(): BookView {
  if (cachedView === null) cachedView = readViewPreference();
  return cachedView;
}

function getServerSnapshot(): null {
  return null;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function subscribeToNothing(): () => void {
  return () => {};
}

export function useIsHydrated(): boolean {
  return useSyncExternalStore(subscribeToNothing, () => true, () => false);
}

export function useViewPreference(): { view: BookView | null; changeView: (view: BookView) => void } {
  const view = useSyncExternalStore<BookView | null>(subscribe, getSnapshot, getServerSnapshot);
  const changeView = useCallback((nextView: BookView) => {
    saveViewPreference(nextView);
    cachedView = nextView;
    listeners.forEach((listener) => listener());
  }, []);
  return { view, changeView };
}
