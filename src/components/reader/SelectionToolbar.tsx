"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { buildAiPrompt, buildAiUrl, type AiPromptInput } from "./askAi";

type LessonInfo = Omit<AiPromptInput, "selection">;

type SelectionToolbarProps = {
  lesson: LessonInfo;
  articleSelector: string;
  onAddNote?: (quote: string) => void;
};

type ToolbarState = { text: string; top: number; left: number } | null;

const TOOLBAR_OFFSET_PX = 48;

function readSelectionInside(articleSelector: string): ToolbarState {
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed || selection.rangeCount === 0) return null;
  const text = selection.toString().trim();
  if (text === "") return null;
  const range = selection.getRangeAt(0);
  const container = range.commonAncestorContainer;
  const containerElement = container instanceof Element ? container : container.parentElement;
  // Both the plain lesson and the book carry the selector, so ask where the selection is, not which comes first.
  if (!containerElement?.closest(articleSelector)) return null;
  const rect = range.getBoundingClientRect();
  return {
    text,
    top: Math.max(rect.top + window.scrollY - TOOLBAR_OFFSET_PX, window.scrollY + 8),
    left: Math.max(rect.left + window.scrollX, 8),
  };
}

export function SelectionToolbar({ lesson, articleSelector, onAddNote }: SelectionToolbarProps) {
  const [toolbar, setToolbar] = useState<ToolbarState>(null);
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "failed">("idle");
  const toolbarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleSelectionChange() {
      const isFocusInToolbar = toolbarRef.current?.contains(document.activeElement) ?? false;
      if (isFocusInToolbar) return;
      setToolbar(readSelectionInside(articleSelector));
      setCopyStatus("idle");
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setToolbar(null);
        return;
      }
      // event.code, not event.key: on macOS Option+A types "å".
      const isFocusShortcut = event.altKey && event.code === "KeyA";
      if (isFocusShortcut && toolbarRef.current) {
        event.preventDefault();
        toolbarRef.current.querySelector<HTMLElement>("a, button")?.focus();
      }
    }
    document.addEventListener("selectionchange", handleSelectionChange);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("selectionchange", handleSelectionChange);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [articleSelector]);

  const copySelection = useCallback(async () => {
    if (!toolbar) return;
    try {
      await navigator.clipboard.writeText(toolbar.text);
      setCopyStatus("copied");
    } catch (error) {
      console.warn("Copy to clipboard failed", error);
      setCopyStatus("failed");
    }
  }, [toolbar]);

  if (!toolbar) return null;

  const prompt = buildAiPrompt({ ...lesson, selection: toolbar.text });
  const keepSelection = (event: React.MouseEvent) => event.preventDefault();

  // Rendered at the end of <body>: in book view the lesson source is hidden, and a hidden parent would hide the toolbar too.
  return createPortal(
    <div
      ref={toolbarRef}
      role="toolbar"
      aria-label="Selected text"
      className="selection-toolbar"
      data-book-omit
      style={{ top: toolbar.top, left: toolbar.left }}
      onMouseDown={keepSelection}
    >
      <a
        href={buildAiUrl("claude", prompt)}
        target="_blank"
        rel="noopener noreferrer"
        title="Opens Claude in a new tab with this passage. The text is sent to Claude under your own account."
      >
        Ask Claude
      </a>
      <a
        href={buildAiUrl("chatgpt", prompt)}
        target="_blank"
        rel="noopener noreferrer"
        title="Opens ChatGPT in a new tab with this passage. The text is sent to ChatGPT under your own account."
      >
        Ask ChatGPT
      </a>
      {onAddNote && (
        <button type="button" onClick={() => onAddNote(toolbar.text)}>
          Add note
        </button>
      )}
      <button type="button" onClick={() => void copySelection()}>
        {copyStatus === "copied" ? "Copied" : copyStatus === "failed" ? "Copy failed" : "Copy"}
      </button>
    </div>,
    document.body,
  );
}
