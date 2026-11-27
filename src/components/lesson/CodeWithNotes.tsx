"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { LineNote } from "@/content/types";
import { EditableBlock } from "@/components/reader/EditableBlock";

type CodeWithNotesProps = {
  html: string;
  notes: readonly LineNote[];
  fileName: string;
};

const DESKTOP_QUERY = "(min-width: 1024px)";

function noteLabel(note: LineNote): string {
  return note.from === note.to ? `Line ${note.from}` : `Line ${note.from}–${note.to}`;
}

function findNoteIndexForLine(notes: readonly LineNote[], lineNumber: number): number | null {
  const index = notes.findIndex((note) => lineNumber >= note.from && lineNumber <= note.to);
  return index === -1 ? null : index;
}

export function CodeWithNotes({ html, notes, fileName }: CodeWithNotesProps) {
  const [activeNoteIndex, setActiveNoteIndex] = useState<number | null>(null);
  const codeRef = useRef<HTMLDivElement>(null);
  const noteRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const headingId = useId();
  const hasNotes = notes.length > 0;

  useEffect(() => {
    const codeElement = codeRef.current;
    if (!codeElement) return;
    const activeNote = activeNoteIndex === null ? null : notes[activeNoteIndex];
    codeElement.querySelectorAll<HTMLElement>("[data-line]").forEach((lineElement) => {
      const lineNumber = Number(lineElement.dataset.line);
      const isInActiveNote = activeNote !== null && lineNumber >= activeNote.from && lineNumber <= activeNote.to;
      lineElement.classList.toggle("is-highlighted", isInActiveNote);
    });
  }, [activeNoteIndex, notes]);

  const handleCodeHover = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      const lineElement = (event.target as HTMLElement).closest<HTMLElement>("[data-line]");
      if (!lineElement) return;
      const noteIndex = findNoteIndexForLine(notes, Number(lineElement.dataset.line));
      setActiveNoteIndex(noteIndex);
      const isDesktop = window.matchMedia(DESKTOP_QUERY).matches;
      if (noteIndex !== null && isDesktop) {
        noteRefs.current[noteIndex]?.scrollIntoView({ block: "nearest" });
      }
    },
    [notes],
  );

  const clearActiveNote = useCallback(() => setActiveNoteIndex(null), []);

  return (
    <figure className={hasNotes ? "code-with-notes has-notes" : "code-with-notes"}>
      <figcaption className="code-file-name">{fileName}</figcaption>
      <div className="code-with-notes-grid">
        <div
          ref={codeRef}
          className="code-pane"
          onMouseOver={handleCodeHover}
          onMouseLeave={clearActiveNote}
          // Shiki escapes the source, so this HTML is safe to inject.
          dangerouslySetInnerHTML={{ __html: html }}
        />
        {hasNotes && (
          <section aria-labelledby={headingId} className="notes-pane">
            <h3 id={headingId}>Line by line</h3>
            <ol className="line-notes">
              {notes.map((note, index) => (
                <li key={`${note.from}-${note.to}`} data-note-range={`${note.from}-${note.to}`}>
                  <button
                    ref={(element) => {
                      noteRefs.current[index] = element;
                    }}
                    type="button"
                    className={activeNoteIndex === index ? "note-label is-highlighted" : "note-label"}
                    onFocus={() => setActiveNoteIndex(index)}
                    onBlur={clearActiveNote}
                    onMouseEnter={() => setActiveNoteIndex(index)}
                    onMouseLeave={clearActiveNote}
                  >
                    {noteLabel(note)}
                  </button>
                  <EditableBlock blockId={`note-${note.from}-${note.to}`}>
                    <p>{note.text}</p>
                  </EditableBlock>
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>
    </figure>
  );
}
