"use client";

import type { ReactNode } from "react";
import { sanitizeHtml } from "@/library/sanitize";
import { useLessonEdit } from "./LessonEditContext";

type EditableBlockProps = { blockId: string; isEditable?: boolean; isFlowContainer?: boolean; children: ReactNode };

export function EditableBlock({ blockId, isEditable = true, isFlowContainer = false, children }: EditableBlockProps) {
  const editState = useLessonEdit();
  if (editState === null || !isEditable) return <>{children}</>;

  const savedHtml = editState.savedBlocks[blockId];
  const shouldShowSaved = savedHtml !== undefined && !editState.isShowingOriginal;
  const sharedProps = {
    "data-edit-block": blockId,
    "data-flow-container": isFlowContainer ? "" : undefined,
    className: editState.isEditing ? "editable-block is-editing" : "editable-block",
    contentEditable: editState.isEditing,
    suppressContentEditableWarning: true,
  };

  if (shouldShowSaved) {
    // Sanitised again at display time: stored data may have been changed outside this site.
    return <div key={`${blockId}-${editState.version}`} {...sharedProps} dangerouslySetInnerHTML={{ __html: sanitizeHtml(savedHtml) }} />;
  }
  return (
    <div key={`${blockId}-${editState.version}`} {...sharedProps}>
      {children}
    </div>
  );
}
