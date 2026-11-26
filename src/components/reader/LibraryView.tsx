"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { deleteNote, emptyLibrary, mergeLibraries, updateNote, validateLibraryJson, type Library, type Note } from "@/library/library";
import { sanitizeHtml } from "@/library/sanitize";
import { useLibrary } from "@/library/useLibrary";
import { NoteItem } from "./NoteItem";

type LessonLink = { title: string; href: string };

type LibraryViewProps = { lessons: Readonly<Record<string, LessonLink>> };

type ImportResult = { kind: "success"; message: string } | { kind: "error"; message: string } | null;

function sanitizeEdits(library: Library): Library {
  const edits = Object.fromEntries(
    Object.entries(library.edits).map(([lessonId, blocks]) => [
      lessonId,
      Object.fromEntries(Object.entries(blocks).map(([blockId, html]) => [blockId, sanitizeHtml(html)])),
    ]),
  );
  return { ...library, edits };
}

function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

function downloadJson(library: Library): void {
  const blob = new Blob([JSON.stringify(library, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "pyfromzero-library.json";
  link.click();
  URL.revokeObjectURL(url);
}

function groupNotesByLesson(notes: readonly Note[]): [string, Note[]][] {
  const groups = new Map<string, Note[]>();
  for (const note of notes) {
    groups.set(note.lessonId, [...(groups.get(note.lessonId) ?? []), note]);
  }
  return [...groups.entries()];
}

export function LibraryView({ lessons }: LibraryViewProps) {
  const { library, isStorageAvailable, update } = useLibrary();
  const [importResult, setImportResult] = useState<ImportResult>(null);
  const confirmRef = useRef<HTMLDialogElement>(null);

  async function importFile(file: File) {
    try {
      const imported = sanitizeEdits(validateLibraryJson(await file.text()));
      let summaryText = "";
      update((current) => {
        const { library: merged, summary } = mergeLibraries(current, imported);
        summaryText = `Imported ${plural(summary.bookmarksAdded, "bookmark")}, ${plural(summary.notesAdded, "note")} and edits for ${plural(summary.lessonsEdited, "lesson")}.`;
        return merged;
      });
      setImportResult({ kind: "success", message: summaryText });
    } catch (error) {
      console.warn("Library import failed", error);
      setImportResult({ kind: "error", message: (error as Error).message });
    }
  }

  const findLesson = (lessonId: string): LessonLink | null => (Object.hasOwn(lessons, lessonId) ? lessons[lessonId] : null);
  const renderLessonLink = (lessonId: string) => {
    const lesson = findLesson(lessonId);
    return lesson ? <Link href={lesson.href}>{lesson.title}</Link> : lessonId;
  };
  const notesByLesson = groupNotesByLesson(library.notes);
  const editedLessonIds = Object.keys(library.edits);

  return (
    <>
      {!isStorageAvailable && (
        <p className="callout">Your browser is blocking storage, so bookmarks, notes and edits can&apos;t be saved on this device.</p>
      )}
      <section aria-labelledby="bookmarks" className="lesson-block">
        <h2 id="bookmarks">Bookmarks</h2>
        {library.bookmarks.length === 0 ? (
          <p className="muted">No bookmarks yet. Use ☆ Bookmark at the top of any lesson.</p>
        ) : (
          <ul className="library-list">
            {library.bookmarks.map((lessonId) => (
              <li key={lessonId}>
                {renderLessonLink(lessonId)}
              </li>
            ))}
          </ul>
        )}
      </section>
      <section aria-labelledby="all-notes" className="lesson-block">
        <h2 id="all-notes">Notes</h2>
        {notesByLesson.length === 0 && <p className="muted">No notes yet. Select text in a lesson and choose “Add note”.</p>}
        {notesByLesson.map(([lessonId, notes]) => (
          <div key={lessonId} className="library-note-group">
            <h3>{renderLessonLink(lessonId)}</h3>
            <ul className="note-list">
              {notes.map((note) => (
                <NoteItem
                  key={note.id}
                  note={note}
                  onUpdate={(noteId, text) => update((current) => updateNote(current, noteId, text))}
                  onDelete={(noteId) => update((current) => deleteNote(current, noteId))}
                />
              ))}
            </ul>
          </div>
        ))}
      </section>
      <section aria-labelledby="edited" className="lesson-block">
        <h2 id="edited">Lessons you have edited</h2>
        {editedLessonIds.length === 0 ? (
          <p className="muted">None yet. Use “Edit this lesson” on any lesson to keep your own version.</p>
        ) : (
          <ul className="library-list">
            {editedLessonIds.map((lessonId) => (
              <li key={lessonId}>
                {renderLessonLink(lessonId)}
              </li>
            ))}
          </ul>
        )}
      </section>
      <section aria-labelledby="backup" className="lesson-block">
        <h2 id="backup">Back up and restore</h2>
        <p className="muted">Everything above lives only in this browser. Export it to keep a copy or move it to another device.</p>
        <div className="note-actions">
          <button type="button" className="header-button" onClick={() => downloadJson(library)}>
            Export
          </button>
          <label className="header-button file-label">
            Import a library file
            <input
              type="file"
              accept="application/json,.json"
              className="visually-hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void importFile(file);
                event.target.value = "";
              }}
            />
          </label>
          <button type="button" className="header-button danger" onClick={() => confirmRef.current?.showModal()}>
            Clear everything
          </button>
        </div>
        {importResult?.kind === "success" && <p role="status">{importResult.message}</p>}
        {importResult?.kind === "error" && (
          <p role="alert" className="error-text">
            {importResult.message}
          </p>
        )}
      </section>
      <dialog ref={confirmRef} aria-labelledby="confirm-clear-title" className="contents-dialog">
        <h2 id="confirm-clear-title">Delete everything?</h2>
        <p>This removes all your bookmarks, notes and edited lessons from this browser. It cannot be undone unless you have an export.</p>
        <div className="note-actions">
          <button type="button" className="header-button" onClick={() => confirmRef.current?.close()}>
            Cancel
          </button>
          <button
            type="button"
            className="header-button danger"
            onClick={() => {
              update(() => emptyLibrary());
              confirmRef.current?.close();
            }}
          >
            Delete everything
          </button>
        </div>
      </dialog>
    </>
  );
}
