"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { resetLessonEdits, saveEdit, type LessonEdits } from "@/library/library";
import { sanitizeHtml } from "@/library/sanitize";
import { useLibrary } from "@/library/useLibrary";

type LessonEditState = {
  isEditing: boolean;
  isShowingOriginal: boolean;
  savedBlocks: LessonEdits;
  version: number;
};

const NO_EDITS: LessonEdits = {};

const LessonEditContext = createContext<LessonEditState | null>(null);

// The book view asks for editing and waits to hear it has finished, so it can return to the pages.
export const START_EDITING_EVENT = "pyfromzero:start-editing";
export const EDITING_FINISHED_EVENT = "pyfromzero:editing-finished";

export function useLessonEdit(): LessonEditState | null {
  return useContext(LessonEditContext);
}

function readEditableBlocks(articleSelector: string): Map<string, string> {
  const blocks = document.querySelectorAll<HTMLElement>(`${articleSelector} [data-edit-block]`);
  return new Map([...blocks].map((block) => [block.dataset.editBlock ?? "", sanitizeHtml(block.innerHTML)]));
}

type LessonEditProviderProps = { lessonId: string; articleSelector: string; children: ReactNode };

export function LessonEditProvider({ lessonId, articleSelector, children }: LessonEditProviderProps) {
  const { library, isStorageAvailable, update } = useLibrary();
  const [isEditing, setIsEditing] = useState(false);
  const [isShowingOriginal, setIsShowingOriginal] = useState(false);
  const [isConfirmingReset, setIsConfirmingReset] = useState(false);
  const [version, setVersion] = useState(0);
  const [baseline, setBaseline] = useState<Map<string, string>>(new Map());
  const savedBlocks = library.edits[lessonId] ?? NO_EDITS;
  const hasSavedEdits = Object.keys(savedBlocks).length > 0;

  const startEditing = useCallback(() => {
    setIsShowingOriginal(false);
    setBaseline(readEditableBlocks(articleSelector));
    setIsEditing(true);
  }, [articleSelector]);

  const saveChanges = useCallback(() => {
    const current = readEditableBlocks(articleSelector);
    const changedBlocks = [...current].filter(([blockId, html]) => blockId !== "" && baseline.get(blockId) !== html);
    update((existing) => changedBlocks.reduce((next, [blockId, html]) => saveEdit(next, lessonId, blockId, html), existing));
    setIsEditing(false);
    // Remounting the blocks discards the DOM the browser changed during editing, so React's tree stays consistent.
    setVersion((value) => value + 1);
    window.dispatchEvent(new Event(EDITING_FINISHED_EVENT));
  }, [articleSelector, baseline, lessonId, update]);

  const cancelEditing = useCallback(() => {
    setIsEditing(false);
    setVersion((value) => value + 1);
    window.dispatchEvent(new Event(EDITING_FINISHED_EVENT));
  }, []);

  useEffect(() => {
    window.addEventListener(START_EDITING_EVENT, startEditing);
    return () => window.removeEventListener(START_EDITING_EVENT, startEditing);
  }, [startEditing]);

  const resetLesson = useCallback(() => {
    update((existing) => resetLessonEdits(existing, lessonId));
    setIsConfirmingReset(false);
    setIsShowingOriginal(false);
    setVersion((value) => value + 1);
  }, [lessonId, update]);

  const state = useMemo(
    () => ({ isEditing, isShowingOriginal, savedBlocks, version }),
    [isEditing, isShowingOriginal, savedBlocks, version],
  );

  return (
    <LessonEditContext.Provider value={state}>
      <div className="edit-bar" role="region" aria-label="Your version of this lesson" data-book-omit>
        {isEditing ? (
          <>
            <p className="edit-bar-message">Editing: click any explanation and type. Code and output stay locked.</p>
            <button type="button" className="header-button" onClick={saveChanges}>
              Save changes
            </button>
            <button type="button" className="header-button" onClick={cancelEditing}>
              Cancel
            </button>
          </>
        ) : (
          <>
            {hasSavedEdits && <p className="edit-bar-message">You&apos;re reading your edited version.</p>}
            <button type="button" className="header-button" disabled={!isStorageAvailable} onClick={startEditing}>
              Edit this lesson
            </button>
            {hasSavedEdits && (
              <button
                type="button"
                className="header-button"
                onClick={() => {
                  setIsShowingOriginal((value) => !value);
                  setVersion((value) => value + 1);
                }}
              >
                {isShowingOriginal ? "Show my version" : "Show original"}
              </button>
            )}
            {hasSavedEdits &&
              (isConfirmingReset ? (
                <>
                  <button type="button" className="header-button danger" onClick={resetLesson}>
                    Confirm reset
                  </button>
                  <button type="button" className="header-button" onClick={() => setIsConfirmingReset(false)}>
                    Keep my version
                  </button>
                </>
              ) : (
                <button type="button" className="header-button" onClick={() => setIsConfirmingReset(true)}>
                  Reset this lesson
                </button>
              ))}
          </>
        )}
      </div>
      {children}
    </LessonEditContext.Provider>
  );
}
