"use client";

import { useState } from "react";
import type { Note } from "@/library/library";

type NoteItemProps = {
  note: Note;
  onUpdate: (noteId: string, text: string) => void;
  onDelete: (noteId: string) => void;
};

export function NoteItem({ note, onUpdate, onDelete }: NoteItemProps) {
  const [draft, setDraft] = useState<string | null>(null);
  const isEditing = draft !== null;
  return (
    <li className="note-item">
      <blockquote className="note-quote">{note.quote}</blockquote>
      {isEditing ? (
        <>
          <textarea
            aria-label="Edit note text"
            className="note-textarea"
            rows={3}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
          <div className="note-actions" data-book-omit>
            <button type="button" className="header-button" onClick={() => setDraft(null)}>
              Cancel
            </button>
            <button
              type="button"
              className="header-button"
              disabled={draft.trim() === ""}
              onClick={() => {
                onUpdate(note.id, draft.trim());
                setDraft(null);
              }}
            >
              Save
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="note-text">{note.text}</p>
          <div className="note-actions" data-book-omit>
            <button type="button" className="header-button" aria-label="Edit note" onClick={() => setDraft(note.text)}>
              Edit
            </button>
            <button type="button" className="header-button" aria-label="Delete note" onClick={() => onDelete(note.id)}>
              Delete
            </button>
          </div>
        </>
      )}
    </li>
  );
}
