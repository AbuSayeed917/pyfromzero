"use client";

import { useState } from "react";
import { addNote, deleteNote, updateNote } from "@/library/library";
import { useLibrary } from "@/library/useLibrary";
import type { AiPromptInput } from "./askAi";
import { NoteComposer } from "./NoteComposer";
import { NoteItem } from "./NoteItem";
import { SelectionToolbar } from "./SelectionToolbar";

type LessonReaderToolsProps = {
  lessonId: string;
  lesson: Omit<AiPromptInput, "selection">;
};

export function LessonReaderTools({ lessonId, lesson }: LessonReaderToolsProps) {
  const { library, isStorageAvailable, update } = useLibrary();
  const [pendingQuote, setPendingQuote] = useState<string | null>(null);
  const lessonNotes = library.notes.filter((note) => note.lessonId === lessonId);

  return (
    <>
      <SelectionToolbar
        lesson={lesson}
        articleSelector="article.lesson"
        onAddNote={isStorageAvailable ? setPendingQuote : undefined}
      />
      <NoteComposer
        quote={pendingQuote}
        onClose={() => setPendingQuote(null)}
        onSave={(text) => {
          const quote = pendingQuote ?? "";
          update((current) =>
            addNote(current, { id: crypto.randomUUID(), lessonId, quote, text, createdAt: new Date().toISOString() }),
          );
        }}
      />
      <section aria-labelledby="my-notes" className="lesson-block my-notes" data-flow-container>
        <h2 id="my-notes">My notes</h2>
        {!isStorageAvailable && (
          <p className="callout">Your browser is blocking storage, so notes can&apos;t be saved on this device.</p>
        )}
        {isStorageAvailable && lessonNotes.length === 0 && (
          <p className="muted">Select any text in this lesson and choose “Add note”. Notes stay in this browser.</p>
        )}
        <ul className="note-list">
          {lessonNotes.map((note) => (
            <NoteItem
              key={note.id}
              note={note}
              onUpdate={(noteId, text) => update((current) => updateNote(current, noteId, text))}
              onDelete={(noteId) => update((current) => deleteNote(current, noteId))}
            />
          ))}
        </ul>
      </section>
    </>
  );
}
