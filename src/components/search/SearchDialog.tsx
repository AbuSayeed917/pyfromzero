"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { rankSearchResults, type SearchEntry } from "@/search/rank";
import { BASE_PATH } from "@/siteConfig";

type IndexState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "failed"; reason: string }
  | { status: "ready"; entries: SearchEntry[] };

function isTypingTarget(element: Element | null): boolean {
  if (!element) return false;
  const isFormField = element.tagName === "INPUT" || element.tagName === "TEXTAREA" || element.tagName === "SELECT";
  return isFormField || (element as HTMLElement).isContentEditable;
}

export function SearchDialog() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [indexState, setIndexState] = useState<IndexState>({ status: "idle" });
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const loadIndex = useCallback(async () => {
    setIndexState({ status: "loading" });
    try {
      const response = await fetch(`${BASE_PATH}/search-index.json`);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      setIndexState({ status: "ready", entries: (await response.json()) as SearchEntry[] });
    } catch (error) {
      console.error("Search index failed to load", error);
      setIndexState({ status: "failed", reason: (error as Error).message });
    }
  }, []);

  const openSearch = useCallback(() => {
    dialogRef.current?.showModal();
    inputRef.current?.focus();
    if (indexState.status === "idle") void loadIndex();
  }, [indexState.status, loadIndex]);

  const closeSearch = useCallback(() => dialogRef.current?.close(), []);

  useEffect(() => {
    function handleSlash(event: KeyboardEvent) {
      const isPlainSlash = event.key === "/" && !event.ctrlKey && !event.metaKey && !event.altKey;
      if (!isPlainSlash || isTypingTarget(document.activeElement)) return;
      event.preventDefault();
      openSearch();
    }
    window.addEventListener("keydown", handleSlash);
    return () => window.removeEventListener("keydown", handleSlash);
  }, [openSearch]);

  const results = useMemo(
    () => (indexState.status === "ready" ? rankSearchResults(indexState.entries, query) : []),
    [indexState, query],
  );

  function handleInputKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((current) => Math.min(current + 1, results.length - 1));
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((current) => Math.max(current - 1, 0));
      return;
    }
    const activeResult = results[activeIndex];
    if (event.key === "Enter" && activeResult) {
      event.preventDefault();
      closeSearch();
      router.push(activeResult.url);
    }
  }

  const hasQuery = query.trim() !== "";

  return (
    <>
      <button type="button" className="header-button" onClick={openSearch}>
        Search
      </button>
      <dialog ref={dialogRef} aria-labelledby="search-title" className="search-dialog">
        <div className="contents-dialog-header">
          <h2 id="search-title">Search the book</h2>
          <button type="button" className="header-button" onClick={closeSearch}>
            Close
          </button>
        </div>
        <input
          ref={inputRef}
          type="search"
          className="search-input"
          placeholder="Search titles and terms, e.g. string"
          aria-label="Search the book"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActiveIndex(0);
          }}
          onKeyDown={handleInputKeyDown}
        />
        <div aria-live="polite" className="search-status">
          {indexState.status === "loading" && <p>Loading…</p>}
          {indexState.status === "failed" && (
            <p>
              Search couldn&apos;t load.{" "}
              <button type="button" className="header-button" onClick={() => void loadIndex()}>
                Retry
              </button>
            </p>
          )}
          {indexState.status === "ready" && hasQuery && results.length === 0 && <p>No results for &quot;{query}&quot;</p>}
        </div>
        {results.length > 0 && (
          <ol className="search-results">
            {results.map((entry, index) => (
              <li key={entry.lessonId}>
                <Link
                  href={entry.url}
                  onClick={closeSearch}
                  className={index === activeIndex ? "search-result is-active" : "search-result"}
                >
                  {entry.title}
                </Link>
              </li>
            ))}
          </ol>
        )}
      </dialog>
    </>
  );
}
