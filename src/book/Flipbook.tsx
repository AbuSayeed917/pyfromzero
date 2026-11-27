"use client";

import { useRouter } from "next/navigation";
import { EDITING_FINISHED_EVENT, START_EDITING_EVENT } from "@/components/reader/LessonEditContext";
import { useReadingMemory } from "@/reading/useReadingMemory";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { collectFlowBlocks, measureBlocks, renderSlice, type FlowBlock } from "./flowBlocks";
import { pageRoles } from "./pageRoles";
import { paginate, type BookPage } from "./paginate";
import { initialTurnState, reduceTurn, type TurnAction, type TurnBounds, type TurnState } from "./turns";
import { loadNeighbourPages, type NeighbourLesson, type NeighbourPages } from "./neighbourPages";
import { useBookInput, type BookCommand } from "./useBookInput";
import { useBookLayout } from "./useBookLayout";
import { useIsHydrated, useViewPreference } from "./useViewPreference";
import type { BookView } from "./viewPreference";

type FlipbookProps = {
  lessonId: string;
  isRecordingReading: boolean;
  barTools: ReactNode;
  lessonNumber: number;
  title: string;
  runningHeadRight: string;
  previous: NeighbourLesson | null;
  next: NeighbourLesson | null;
  children: ReactNode;
};

type NeighbourState =
  | { status: "idle" }
  | { status: "ready"; key: string; next: NeighbourPages | null; previous: NeighbourPages | null };

type VirtualPage = { neighbour: "next" | "previous" | "blank"; neighbourIndex: number; pageCount: number; title: string; runningHeadRight: string };

// Resolves a page index outside this lesson (used during a turn, and for the blank right page of an odd
// last spread) to the neighbouring lesson's page it stands for.
function resolveVirtualPage(
  index: number,
  pageCount: number,
  mode: "spread" | "single",
  next: NeighbourLesson | null,
  previous: NeighbourLesson | null,
  loaded: { next: NeighbourPages | null; previous: NeighbourPages | null },
): VirtualPage {
  const blank: VirtualPage = { neighbour: "blank", neighbourIndex: 0, pageCount, title: "", runningHeadRight: "" };
  if (index >= pageCount) {
    const firstNextIndex = mode === "spread" ? pageCount + (pageCount % 2) : pageCount;
    const offset = index - firstNextIndex;
    if (offset < 0 || !next || !loaded.next) return blank;
    return { neighbour: "next", neighbourIndex: offset, pageCount: loaded.next.pageCount, title: next.title, runningHeadRight: next.runningHeadRight };
  }
  if (!previous || !loaded.previous) return blank;
  const previousCount = loaded.previous.pageCount;
  const lastSpreadLeft = (Math.ceil(previousCount / 2) - 1) * 2;
  const neighbourIndex = mode === "spread" ? lastSpreadLeft + (index + 2) : previousCount + index;
  if (neighbourIndex >= previousCount) return { ...blank, pageCount: previousCount };
  return { neighbour: "previous", neighbourIndex, pageCount: previousCount, title: previous.title, runningHeadRight: previous.runningHeadRight };
}

type BlockAnchor = { blockId: number; unit: number };

type PaginationState = { status: "pending" } | { status: "error" } | { status: "ready"; pages: BookPage[] };

const REPAGINATE_DELAY_MS = 150;
const TURN_MS = 600;
const FADE_MS = 150;
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

// Browsers only download a font once text needs it, so measuring before that would use the fallback font's sizes.
async function loadBookFonts(measurer: HTMLElement): Promise<void> {
  const bookFamily = getComputedStyle(measurer).fontFamily;
  const codeFamily = getComputedStyle(document.documentElement).getPropertyValue("--font-code").trim();
  const fonts = [bookFamily, codeFamily]
    .filter((family) => family !== "")
    .flatMap((family) => [`400 14px ${family}`, `700 14px ${family}`, `italic 400 14px ${family}`]);
  // A font that fails to download is not fatal: the pages are then measured and drawn in the same fallback font.
  const results = await Promise.allSettled(fonts.map((font) => document.fonts.load(font)));
  results
    .filter((result): result is PromiseRejectedResult => result.status === "rejected")
    .forEach((result) => console.warn("A book font could not be loaded; using the fallback font", result.reason));
  await document.fonts.ready;
}

function pageIndexFromHash(hash: string, pageCount: number, findTermPage: (termId: string) => number | null): number | null {
  if (hash === "#page-last") return pageCount - 1;
  const pageMatch = /^#page-(\d+)$/.exec(hash);
  if (pageMatch) return Math.min(Math.max(Number(pageMatch[1]) - 1, 0), pageCount - 1);
  const termMatch = /^#(term-[a-z0-9-]+)$/.exec(hash);
  return termMatch ? findTermPage(termMatch[1]) : null;
}

function describePosition(firstPage: number, lastPage: number, pageCount: number): string {
  return firstPage === lastPage ? `Page ${firstPage + 1} of ${pageCount}` : `Page ${firstPage + 1}–${lastPage + 1} of ${pageCount}`;
}

function subscribeToReducedMotion(onChange: () => void): () => void {
  const query = window.matchMedia(REDUCED_MOTION_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function useIsReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeToReducedMotion,
    () => window.matchMedia(REDUCED_MOTION_QUERY).matches,
    () => false,
  );
}

function findPageForAnchor(pages: readonly BookPage[], anchor: BlockAnchor): number | null {
  const index = pages.findIndex((page) =>
    page.slices.some(
      (slice) => slice.blockId === anchor.blockId && (slice.from === null || (anchor.unit >= slice.from && anchor.unit < (slice.to ?? 0))),
    ),
  );
  return index === -1 ? null : index;
}

function highlightNoteLines(note: HTMLElement, isHighlighted: boolean): void {
  const [from, to] = (note.dataset.noteRange ?? "0-0").split("-").map(Number);
  const figure = note.closest(".code-with-notes");
  figure?.querySelectorAll<HTMLElement>("[data-line]").forEach((line) => {
    const lineNumber = Number(line.dataset.line);
    line.classList.toggle("is-highlighted", isHighlighted && lineNumber >= from && lineNumber <= to);
  });
  note.querySelector(".note-label")?.classList.toggle("is-highlighted", isHighlighted);
}

export function Flipbook({
  lessonId,
  isRecordingReading,
  barTools,
  lessonNumber,
  title,
  runningHeadRight,
  previous,
  next,
  children,
}: FlipbookProps) {
  const router = useRouter();
  const { view: preferredView, changeView: storeView } = useViewPreference();
  const [isEditingOverride, setIsEditingOverride] = useState(false);
  const view: BookView | null = isEditingOverride ? "article" : preferredView;
  const { recordPage } = useReadingMemory();
  const anchorRef = useRef<BlockAnchor | null>(null);
  const hashPageSizeRef = useRef<string | null>(null);
  const isHydrated = useIsHydrated();
  const isReducedMotion = useIsReducedMotion();
  const layout = useBookLayout();
  const contentHeight = layout.pageSize.contentHeight;
  const [pagination, setPagination] = useState<PaginationState>({ status: "pending" });
  const [neighbours, setNeighbours] = useState<NeighbourState>({ status: "idle" });
  const sourceRef = useRef<HTMLDivElement>(null);
  const measurerRef = useRef<HTMLDivElement>(null);
  const bookRef = useRef<HTMLElement>(null);
  const blocksRef = useRef<FlowBlock[]>([]);
  const pageContentRefs = useRef<(HTMLDivElement | null)[]>([]);
  const initialHashRef = useRef<string | null>(null);
  const hasReaderTurnedRef = useRef(false);
  const firstVisiblePageRef = useRef(0);

  const pages = useMemo(() => (pagination.status === "ready" ? pagination.pages : []), [pagination]);
  const isSpread = layout.mode === "spread";
  const stepCount = isSpread ? Math.ceil(pages.length / 2) : pages.length;
  const stepCountRef = useRef(stepCount);
  useLayoutEffect(() => {
    stepCountRef.current = stepCount;
  }, [stepCount]);
  // Each action carries the step count it was sent with, so the reducer never reads a ref during render.
  const hasNext = next !== null;
  const hasPrevious = previous !== null;
  const [turnState, dispatchCounted] = useReducer(
    (state: TurnState, action: TurnAction & { bounds: TurnBounds }) => reduceTurn(state, action, action.bounds),
    initialTurnState(0),
  );
  const dispatchTurn = useCallback(
    (action: TurnAction) => dispatchCounted({ ...action, bounds: { stepCount: stepCountRef.current, hasNext, hasPrevious } }),
    [hasNext, hasPrevious],
  );
  const stepForPage = useCallback((pageIndex: number) => (isSpread ? Math.floor(pageIndex / 2) : pageIndex), [isSpread]);

  const repaginate = useCallback(async () => {
    const source = sourceRef.current;
    const measurer = measurerRef.current;
    if (!source || !measurer) return;
    if (initialHashRef.current === null) initialHashRef.current = window.location.hash;
    try {
      await loadBookFonts(measurer);
      const blocks = collectFlowBlocks(source);
      const nextPages = paginate(measureBlocks(blocks, measurer), contentHeight);
      measurer.replaceChildren();
      blocksRef.current = blocks;
      setPagination({ status: "ready", pages: nextPages });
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
    const scheduleRepaginate = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => void repaginate(), REPAGINATE_DELAY_MS);
    };
    // Saved edits, new notes, hydration and late fonts all change the layout; the pages must follow.
    const observer = new MutationObserver(scheduleRepaginate);
    observer.observe(source, { childList: true, subtree: true, characterData: true });
    document.fonts.addEventListener("loadingdone", scheduleRepaginate);
    return () => {
      document.fonts.removeEventListener("loadingdone", scheduleRepaginate);
      observer.disconnect();
      window.clearTimeout(timer);
    };
  }, [view, repaginate]);

  useLayoutEffect(() => {
    if (pagination.status !== "ready") return;
    pagination.pages.forEach((page, index) => {
      pageContentRefs.current[index]?.replaceChildren(
        ...page.slices.map((slice) => renderSlice(blocksRef.current[slice.blockId], slice)),
      );
    });
  }, [pagination]);

  const findTermPage = useCallback((termId: string): number | null => {
    const index = pageContentRefs.current.findIndex((content) => content?.querySelector(`#${CSS.escape(termId)}`));
    return index === -1 ? null : index;
  }, []);

  // Re-cutting (fonts finishing, edits, a new page size) can change the page count, so the address keeps
  // deciding the page until the reader turns one; after that, the first page they were looking at does.
  useLayoutEffect(() => {
    if (pagination.status !== "ready") return;
    const pageCount = pagination.pages.length;
    // The address only describes pages of the size it was written for; after a resize to another page size,
    // the block the reader was looking at decides where they land.
    if (hashPageSizeRef.current === null) hashPageSizeRef.current = layout.pageSize.name;
    const isSamePageSize = hashPageSizeRef.current === layout.pageSize.name;
    const canUseHash = !hasReaderTurnedRef.current && isSamePageSize;
    const fromHash = canUseHash ? pageIndexFromHash(initialHashRef.current ?? "", pageCount, findTermPage) : null;
    const fromAnchor = anchorRef.current !== null ? findPageForAnchor(pagination.pages, anchorRef.current) : null;
    const pageIndex = fromHash ?? fromAnchor ?? Math.min(firstVisiblePageRef.current, pageCount - 1);
    stepCountRef.current = isSpread ? Math.ceil(pageCount / 2) : pageCount;
    dispatchTurn({ type: "jump", to: stepForPage(pageIndex) });
  }, [pagination, findTermPage, stepForPage, isSpread, dispatchTurn, layout.pageSize.name]);

  useEffect(() => {
    if (pagination.status !== "ready") return;
    const followHash = () => {
      const fromHash = pageIndexFromHash(window.location.hash, pages.length, findTermPage);
      if (fromHash !== null) dispatchTurn({ type: "jump", to: stepForPage(fromHash) });
    };
    window.addEventListener("hashchange", followHash);
    return () => window.removeEventListener("hashchange", followHash);
  }, [pagination.status, pages.length, findTermPage, stepForPage, dispatchTurn]);

  const firstVisiblePage = isSpread ? turnState.position * 2 : turnState.position;
  const lastVisiblePage = Math.min(isSpread ? firstVisiblePage + 1 : firstVisiblePage, pages.length - 1);

  useEffect(() => {
    if (view !== "book" || pagination.status !== "ready" || turnState.turning !== null) return;
    firstVisiblePageRef.current = firstVisiblePage;
    const firstSlice = pages[firstVisiblePage]?.slices[0];
    if (firstSlice) anchorRef.current = { blockId: firstSlice.blockId, unit: firstSlice.from ?? 0 };
    if (isRecordingReading) recordPage(lessonId, firstVisiblePage + 1);
    const isUntouchedTermLink = /^#term-/.test(window.location.hash) && !hasReaderTurnedRef.current;
    if (!isUntouchedTermLink) window.history.replaceState(window.history.state, "", `#page-${firstVisiblePage + 1}`);
  }, [view, pagination.status, firstVisiblePage, turnState.turning, pages, isRecordingReading, lessonId, recordPage]);

  useEffect(() => {
    if (turnState.turning === null) return;
    const timer = window.setTimeout(() => dispatchTurn({ type: "finished" }), isReducedMotion ? FADE_MS : TURN_MS);
    return () => window.clearTimeout(timer);
  }, [turnState.turning, isReducedMotion, dispatchTurn]);

  useEffect(() => {
    if (turnState.exit === null) return;
    const neighbour = turnState.exit === "next" ? next : previous;
    if (neighbour === null) return;
    // The leaf has already landed on the neighbouring lesson's pages, so opening that lesson shows the same spread.
    router.push(`${neighbour.href}${turnState.exit === "next" ? "#page-1" : "#page-last"}`);
  }, [turnState.exit, next, previous, router]);

  useEffect(() => {
    const measurer = measurerRef.current;
    if (pagination.status !== "ready" || view !== "book" || !measurer) return;
    const key = `${layout.mode}|${contentHeight}`;
    let isCancelled = false;
    const load = async (neighbour: NeighbourLesson | null, wanted: "first" | "last"): Promise<NeighbourPages | null> => {
      if (neighbour === null) return null;
      try {
        return await loadNeighbourPages(neighbour.href, measurer, contentHeight, wanted, layout.mode);
      } catch (error) {
        console.warn(`Could not prepare ${neighbour.href} for page turning; its pages will turn as blank paper`, error);
        return null;
      }
    };
    void Promise.all([load(next, "first"), load(previous, "last")]).then(([nextPages, previousPages]) => {
      if (!isCancelled) setNeighbours({ status: "ready", key, next: nextPages, previous: previousPages });
    });
    return () => {
      isCancelled = true;
    };
  }, [pagination.status, view, layout.mode, contentHeight, next, previous]);

  const handleCommand = useCallback((command: BookCommand) => {
    hasReaderTurnedRef.current = true;
    if (command === "first") dispatchTurn({ type: "jump", to: 0 });
    if (command === "last") dispatchTurn({ type: "jump", to: stepCountRef.current - 1 });
    if (command === "forward" || command === "back") dispatchTurn({ type: "request", direction: command });
  }, [dispatchTurn]);

  const isBookShown = view === "book" && pagination.status === "ready";
  useBookInput(bookRef, isBookShown, handleCommand);

  useEffect(() => {
    if (!isBookShown) return;
    const book = bookRef.current;
    if (!book) return;
    // Pages are copies without React handlers, so note highlighting is handled once, here, for every page.
    const handleEnter = (event: Event) => {
      const note = (event.target as Element | null)?.closest<HTMLElement>("[data-note-range]");
      if (note) highlightNoteLines(note, true);
    };
    const handleLeave = (event: Event) => {
      const note = (event.target as Element | null)?.closest<HTMLElement>("[data-note-range]");
      if (note) highlightNoteLines(note, false);
    };
    book.addEventListener("mouseover", handleEnter);
    book.addEventListener("focusin", handleEnter);
    book.addEventListener("mouseout", handleLeave);
    book.addEventListener("focusout", handleLeave);
    return () => {
      book.removeEventListener("mouseover", handleEnter);
      book.removeEventListener("focusin", handleEnter);
      book.removeEventListener("mouseout", handleLeave);
      book.removeEventListener("focusout", handleLeave);
    };
  }, [isBookShown]);

  useEffect(() => {
    const returnToBook = () => setIsEditingOverride(false);
    window.addEventListener(EDITING_FINISHED_EVENT, returnToBook);
    return () => window.removeEventListener(EDITING_FINISHED_EVENT, returnToBook);
  }, []);

  const startEditing = useCallback(() => {
    setIsEditingOverride(true);
    // The editing view must be on screen before the editor reads it, so ask on the next frame.
    window.requestAnimationFrame(() => window.dispatchEvent(new Event(START_EDITING_EVENT)));
  }, []);

  const changeView = useCallback(
    (nextView: BookView) => {
      if (nextView === "book") setPagination({ status: "pending" });
      setIsEditingOverride(false);
      storeView(nextView);
    },
    [storeView],
  );

  const roles = pageRoles(turnState, layout.mode, pages.length, isReducedMotion);
  const isAtVeryStart = turnState.position === 0 && previous === null;
  const isAtVeryEnd = turnState.position >= stepCount - 1 && next === null;
  const neighbourKey = `${layout.mode}|${contentHeight}`;
  const loadedNeighbours =
    neighbours.status === "ready" && neighbours.key === neighbourKey
      ? { next: neighbours.next, previous: neighbours.previous }
      : { next: null, previous: null };
  const virtualIndexes = [...roles.keys()].filter((index) => index < 0 || index >= pages.length);
  const bookClassName = [
    "book",
    "lesson-root",
    `book-${layout.mode}`,
    `book-size-${layout.pageSize.name}`,
    turnState.turning !== null && isReducedMotion ? "is-crossfade" : "",
  ]
    .filter((name) => name !== "")
    .join(" ");

  return (
    <div
      className="flipbook"
      data-state={pagination.status}
      data-view={view ?? "book"}
      data-hydrated={isHydrated ? "" : undefined}
      data-neighbours={neighbours.status === "ready" && neighbours.key === neighbourKey ? "ready" : "loading"}
    >
      <div ref={sourceRef} className="flip-source" hidden={isBookShown}>
        {children}
      </div>
      {isBookShown && (
        <div className="book-desk-row">
          <button
            type="button"
            className="book-arrow"
            aria-label="Previous page"
            disabled={isAtVeryStart}
            onClick={() => handleCommand("back")}
          >
            ‹
          </button>
          <div
            className="book-stage"
            style={{ width: layout.bookWidth * layout.scale, height: layout.pageSize.height * layout.scale }}
          >
            <section
              ref={bookRef}
              aria-label="Book"
              className={bookClassName}
              data-turning={turnState.turning !== null ? turnState.turning.direction : undefined}
              style={{ width: layout.bookWidth, height: layout.pageSize.height, transform: `scale(${layout.scale})` }}
            >
              {pages.map((_, index) => {
                const role = roles.get(index);
                const isVisible = role !== undefined;
                const side = isSpread && index % 2 === 1 ? "is-right" : "is-left";
                const className = [
                  "book-page",
                  side,
                  role ? `slot-${role.slot}` : "",
                  role?.motion ? `motion-${role.motion}` : "",
                ]
                  .filter((name) => name !== "")
                  .join(" ");
                return (
                  <article
                    key={index}
                    className={className}
                    data-index={index}
                    hidden={!isVisible}
                    inert={!isVisible || (role?.motion ?? null) !== null}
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
              {virtualIndexes.map((index) => {
                const role = roles.get(index);
                const virtual = resolveVirtualPage(index, pages.length, layout.mode, next, previous, loadedNeighbours);
                const neighbourPages = virtual.neighbour === "next" ? loadedNeighbours.next : virtual.neighbour === "previous" ? loadedNeighbours.previous : null;
                const content = neighbourPages?.pages.get(virtual.neighbourIndex) ?? [];
                const side = isSpread && Math.abs(index) % 2 === 1 ? "is-right" : "is-left";
                const className = ["book-page", side, role ? `slot-${role.slot}` : "", role?.motion ? `motion-${role.motion}` : ""]
                  .filter((name) => name !== "")
                  .join(" ");
                return (
                  <article key={`virtual-${index}`} className={className} data-neighbour={virtual.neighbour} inert aria-hidden="true">
                    {virtual.neighbour !== "blank" && (
                      <p className="book-running-head">{virtual.neighbourIndex % 2 === 0 ? virtual.title : virtual.runningHeadRight}</p>
                    )}
                    <div
                      className="book-page-content prose"
                      ref={(element) => {
                        element?.replaceChildren(...content.map((wrap) => wrap.cloneNode(true)));
                      }}
                    />
                    {virtual.neighbour !== "blank" && (
                      <p className="book-folio">
                        {virtual.neighbourIndex + 1} / {virtual.pageCount}
                      </p>
                    )}
                  </article>
                );
              })}
            </section>
          </div>
          <button
            type="button"
            className="book-arrow"
            aria-label="Next page"
            disabled={isAtVeryEnd}
            onClick={() => handleCommand("forward")}
          >
            ›
          </button>
        </div>
      )}
      <div className="book-bar" data-book-omit>
        {isBookShown && (
          <p className="book-status" aria-live="polite">
            Lesson {lessonNumber} · {describePosition(firstVisiblePage, lastVisiblePage, pages.length)}
          </p>
        )}
        {isBookShown && barTools}
        {isBookShown && (
          <button type="button" className="header-button" onClick={startEditing}>
            Edit this lesson
          </button>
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
