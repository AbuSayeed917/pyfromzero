"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { collectFlowBlocks, measureBlocks, renderSlice, type FlowBlock } from "./flowBlocks";
import { paginate, type BookPage } from "./paginate";
import { useBookLayout } from "./useBookLayout";
import { useIsHydrated, useViewPreference } from "./useViewPreference";
import type { BookView } from "./viewPreference";

type FlipbookProps = {
  lessonNumber: number;
  title: string;
  runningHeadRight: string;
  children: ReactNode;
};

type PaginationState = { status: "pending" } | { status: "error" } | { status: "ready"; pages: BookPage[] };

const REPAGINATE_DELAY_MS = 150;

// Browsers only download a font once text needs it, so measuring before that would use the fallback font's sizes.
async function loadBookFonts(measurer: HTMLElement): Promise<void> {
  const bookFamily = getComputedStyle(measurer).fontFamily;
  const codeFamily = getComputedStyle(document.documentElement).getPropertyValue("--font-code").trim();
  const loads = [bookFamily, codeFamily]
    .filter((family) => family !== "")
    .flatMap((family) => [`400 14px ${family}`, `700 14px ${family}`, `italic 400 14px ${family}`])
    .map((font) => document.fonts.load(font));
  await Promise.all(loads);
  await document.fonts.ready;
}

function pageIndexFromHash(hash: string, pages: readonly BookPage[], findTermPage: (termId: string) => number | null): number | null {
  if (hash === "#page-last") return pages.length - 1;
  const pageMatch = /^#page-(\d+)$/.exec(hash);
  if (pageMatch) return Math.min(Math.max(Number(pageMatch[1]) - 1, 0), pages.length - 1);
  const termMatch = /^#(term-[a-z0-9-]+)$/.exec(hash);
  return termMatch ? findTermPage(termMatch[1]) : null;
}

function visiblePageIndexes(pageIndex: number, mode: "spread" | "single", pageCount: number): number[] {
  if (mode === "single") return [pageIndex];
  const leftIndex = pageIndex - (pageIndex % 2);
  return [leftIndex, leftIndex + 1].filter((index) => index < pageCount);
}

function describePosition(visible: readonly number[], pageCount: number): string {
  const first = visible[0] + 1;
  const last = visible[visible.length - 1] + 1;
  return first === last ? `Page ${first} of ${pageCount}` : `Page ${first}–${last} of ${pageCount}`;
}

export function Flipbook({ lessonNumber, title, runningHeadRight, children }: FlipbookProps) {
  const { view, changeView: storeView } = useViewPreference();
  const isHydrated = useIsHydrated();
  const [pagination, setPagination] = useState<PaginationState>({ status: "pending" });
  const [pageIndex, setPageIndex] = useState(0);
  const layout = useBookLayout();
  const contentHeight = layout.pageSize.contentHeight;
  const sourceRef = useRef<HTMLDivElement>(null);
  const measurerRef = useRef<HTMLDivElement>(null);
  const blocksRef = useRef<FlowBlock[]>([]);
  const pageContentRefs = useRef<(HTMLDivElement | null)[]>([]);
  const hasAppliedHashRef = useRef(false);
  const initialHashRef = useRef<string | null>(null);
  const hasReaderTurnedRef = useRef(false);

  const repaginate = useCallback(async () => {
    const source = sourceRef.current;
    const measurer = measurerRef.current;
    if (!source || !measurer) return;
    if (initialHashRef.current === null) initialHashRef.current = window.location.hash;
    try {
      await loadBookFonts(measurer);
      const blocks = collectFlowBlocks(source);
      const pages = paginate(measureBlocks(blocks, measurer), contentHeight);
      measurer.replaceChildren();
      blocksRef.current = blocks;
      setPagination({ status: "ready", pages });
    } catch (error) {
      console.error("Could not lay out the lesson as book pages; showing it as one page instead", error);
      setPagination({ status: "error" });
    }
  }, [contentHeight]);

  useEffect(() => {
    if (view !== "book") return;
    void repaginate();
    const source = sourceRef.current;
    if (!source) return;
    let timer: number | undefined;
    // Saved edits, new notes and hydration all change the source; the pages must follow.
    const observer = new MutationObserver(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => void repaginate(), REPAGINATE_DELAY_MS);
    });
    observer.observe(source, { childList: true, subtree: true, characterData: true });
    const scheduleFromFonts = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => void repaginate(), REPAGINATE_DELAY_MS);
    };
    document.fonts.addEventListener("loadingdone", scheduleFromFonts);
    return () => {
      document.fonts.removeEventListener("loadingdone", scheduleFromFonts);
      observer.disconnect();
      window.clearTimeout(timer);
    };
  }, [view, repaginate]);

  const pages = useMemo(() => (pagination.status === "ready" ? pagination.pages : []), [pagination]);

  useLayoutEffect(() => {
    if (pagination.status !== "ready") return;
    pagination.pages.forEach((page, index) => {
      const content = pageContentRefs.current[index];
      if (!content) return;
      content.replaceChildren(
        ...page.slices.map((slice) => renderSlice(blocksRef.current[slice.blockId], slice)),
      );
    });
  }, [pagination]);

  const findTermPage = useCallback((termId: string): number | null => {
    const index = pageContentRefs.current.findIndex((content) => content?.querySelector(`#${CSS.escape(termId)}`));
    return index === -1 ? null : index;
  }, []);

  useLayoutEffect(() => {
    if (pagination.status !== "ready") return;
    // Re-cutting (fonts finishing, edits) can change the page count, so the address keeps deciding the page until the reader turns one.
    if (!hasReaderTurnedRef.current) {
      hasAppliedHashRef.current = true;
      const fromHash = pageIndexFromHash(initialHashRef.current ?? "", pagination.pages, findTermPage);
      if (fromHash !== null) setPageIndex(fromHash);
      return;
    }
    setPageIndex((current) => Math.min(current, pagination.pages.length - 1));
  }, [pagination, findTermPage]);

  useEffect(() => {
    if (pagination.status !== "ready") return;
    const followHash = () => {
      const fromHash = pageIndexFromHash(window.location.hash, pagination.pages, findTermPage);
      if (fromHash !== null) setPageIndex(fromHash);
    };
    window.addEventListener("hashchange", followHash);
    return () => window.removeEventListener("hashchange", followHash);
  }, [pagination, findTermPage]);

  useEffect(() => {
    if (view !== "book" || pagination.status !== "ready" || !hasAppliedHashRef.current) return;
    const isTermHash = /^#term-/.test(window.location.hash);
    if (isTermHash && !hasReaderTurnedRef.current) return;
    window.history.replaceState(window.history.state, "", `#page-${pageIndex + 1}`);
  }, [view, pageIndex, pagination.status, pages, findTermPage]);

  const changeView = useCallback(
    (nextView: BookView) => {
      if (nextView === "book") setPagination({ status: "pending" });
      storeView(nextView);
    },
    [storeView],
  );

  const isBookShown = view === "book" && pagination.status === "ready";
  const visible = visiblePageIndexes(pageIndex, layout.mode, pages.length);
  const visibleSet = new Set(visible);

  return (
    <div className="flipbook" data-state={pagination.status} data-view={view ?? "book"} data-hydrated={isHydrated ? "" : undefined}>
      <div ref={sourceRef} className="flip-source" hidden={isBookShown}>
        {children}
      </div>
      {isBookShown && (
        <div
          className="book-stage"
          style={{ width: layout.bookWidth * layout.scale, height: layout.pageSize.height * layout.scale }}
        >
          <section
            aria-label="Book"
            className={`book lesson-root book-${layout.mode} book-size-${layout.pageSize.name}`}
            style={{ width: layout.bookWidth, transform: `scale(${layout.scale})` }}
          >
            {pages.map((_, index) => {
              const isVisible = visibleSet.has(index);
              const side = layout.mode === "spread" && index % 2 === 1 ? "right" : "left";
              return (
                <article
                  key={index}
                  className={`book-page is-${side}`}
                  data-index={index}
                  hidden={!isVisible}
                  inert={!isVisible}
                  aria-label={`Page ${index + 1} of ${pages.length}`}
                >
                  <p className="book-running-head" aria-hidden="true">
                    {index % 2 === 0 ? title : runningHeadRight}
                  </p>
                  <div
                    className="book-page-content prose"
                    ref={(element) => {
                      pageContentRefs.current[index] = element;
                    }}
                  />
                  <p className="book-folio" aria-hidden="true">
                    {index + 1} / {pages.length}
                  </p>
                </article>
              );
            })}
          </section>
        </div>
      )}
      <div className="book-bar" data-book-omit>
        {isBookShown && (
          <p className="book-status" aria-live="polite">
            Lesson {lessonNumber} · {describePosition(visible, pages.length)}
          </p>
        )}
        {view !== "article" ? (
          <button type="button" className="header-button" onClick={() => changeView("article")}>
            Read as one page
          </button>
        ) : (
          <button type="button" className="header-button" onClick={() => changeView("book")}>
            Read as a book
          </button>
        )}
      </div>
      <div className={`book-measure book-size-${layout.pageSize.name}`} aria-hidden="true">
        <div className="book-page">
          <div ref={measurerRef} className="book-page-content prose" />
        </div>
      </div>
    </div>
  );
}
