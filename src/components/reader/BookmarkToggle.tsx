"use client";

import { toggleBookmark } from "@/library/library";
import { useLibrary } from "@/library/useLibrary";

type BookmarkToggleProps = { lessonId: string };

export function BookmarkToggle({ lessonId }: BookmarkToggleProps) {
  const { library, isStorageAvailable, update } = useLibrary();
  const isBookmarked = library.bookmarks.includes(lessonId);
  return (
    <button
      type="button"
      className="bookmark-toggle"
      data-book-omit
      aria-pressed={isBookmarked}
      aria-label="Bookmark this lesson"
      disabled={!isStorageAvailable}
      onClick={() => update((current) => toggleBookmark(current, lessonId))}
    >
      <span aria-hidden="true">{isBookmarked ? "★" : "☆"}</span> {isBookmarked ? "Bookmarked" : "Bookmark"}
    </button>
  );
}
