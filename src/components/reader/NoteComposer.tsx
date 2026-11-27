"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useIsHydrated } from "@/book/useViewPreference";

type NoteComposerProps = {
  quote: string | null;
  onSave: (text: string) => void;
  onClose: () => void;
};

export function NoteComposer({ quote, onSave, onClose }: NoteComposerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [text, setText] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (quote !== null && !dialog.open) {
      setText("");
      dialog.showModal();
    }
    if (quote === null && dialog.open) dialog.close();
  }, [quote]);

  const isSaveDisabled = text.trim() === "";
  const isHydrated = useIsHydrated();
  if (!isHydrated) return null;

  // Rendered at the end of <body> so the dialog can open while the lesson source is hidden behind the book.
  return createPortal(
    <dialog ref={dialogRef} aria-labelledby="note-composer-title" className="contents-dialog note-composer" onClose={onClose}>
      <h2 id="note-composer-title">Add a note</h2>
      {quote !== null && <blockquote className="note-quote">{quote}</blockquote>}
      <form
        method="dialog"
        onSubmit={(event) => {
          event.preventDefault();
          if (isSaveDisabled) return;
          onSave(text.trim());
          dialogRef.current?.close();
        }}
      >
        <label htmlFor="note-composer-text">Your note</label>
        <textarea
          id="note-composer-text"
          className="note-textarea"
          rows={4}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <div className="note-actions">
          <button type="button" className="header-button" onClick={() => dialogRef.current?.close()}>
            Cancel
          </button>
          <button type="submit" className="header-button" disabled={isSaveDisabled}>
            Save note
          </button>
        </div>
      </form>
    </dialog>,
    document.body,
  );
}
