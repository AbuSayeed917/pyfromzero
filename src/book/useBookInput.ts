"use client";

import { useEffect, type RefObject } from "react";

export type BookCommand = "forward" | "back" | "first" | "last";

const FORM_CONTROL_TAGS = new Set(["INPUT", "TEXTAREA", "SELECT"]);
const PRESSABLE_TAGS = new Set(["BUTTON", "A", "SUMMARY", ...FORM_CONTROL_TAGS]);
const SWIPE_MIN_DISTANCE_PX = 50;
const EDGE_FRACTION = 0.25;

function isTyping(element: Element | null): boolean {
  if (!(element instanceof HTMLElement)) return false;
  return FORM_CONTROL_TAGS.has(element.tagName) || element.isContentEditable;
}

function isHorizontallyScrollable(element: Element | null): boolean {
  if (!(element instanceof HTMLElement)) return false;
  const overflowX = getComputedStyle(element).overflowX;
  return (overflowX === "auto" || overflowX === "scroll") && element.scrollWidth > element.clientWidth;
}

function hasTextSelection(): boolean {
  const selection = window.getSelection();
  return selection !== null && !selection.isCollapsed;
}

export function commandForKey(event: KeyboardEvent): BookCommand | null {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return null;
  const focused = document.activeElement;
  if (isTyping(focused) || document.querySelector("dialog[open]") !== null) return null;

  if (event.key === " ") {
    // Space presses a focused button or link; it only turns pages from plain reading focus.
    const isPressable = focused instanceof HTMLElement && PRESSABLE_TAGS.has(focused.tagName);
    if (isPressable) return null;
    return event.shiftKey ? "back" : "forward";
  }
  if (event.shiftKey) return null;
  const isArrow = event.key === "ArrowLeft" || event.key === "ArrowRight";
  if (isArrow && isHorizontallyScrollable(focused)) return null;
  if (event.key === "ArrowRight" || event.key === "PageDown") return "forward";
  if (event.key === "ArrowLeft" || event.key === "PageUp") return "back";
  if (event.key === "Home") return "first";
  if (event.key === "End") return "last";
  return null;
}

function commandForClick(event: MouseEvent): BookCommand | null {
  const target = event.target as Element | null;
  if (!target || target.closest("a, button, summary, [data-note-range]") || hasTextSelection()) return null;
  const page = target.closest<HTMLElement>(".book-page");
  if (!page) return null;
  const box = page.getBoundingClientRect();
  const fraction = (event.clientX - box.left) / box.width;
  const isLeftPage = page.classList.contains("slot-left");
  const isRightPage = page.classList.contains("slot-right");
  if (fraction <= EDGE_FRACTION && !isRightPage) return "back";
  if (fraction >= 1 - EDGE_FRACTION && !isLeftPage) return "forward";
  return null;
}

export function useBookInput(
  bookRef: RefObject<HTMLElement | null>,
  isEnabled: boolean,
  onCommand: (command: BookCommand) => void,
): void {
  useEffect(() => {
    if (!isEnabled) return;
    const book = bookRef.current;
    let swipeStart: { x: number; y: number } | null = null;

    const handleKeyDown = (event: KeyboardEvent) => {
      const command = commandForKey(event);
      if (command === null) return;
      event.preventDefault();
      onCommand(command);
    };
    const handleClick = (event: MouseEvent) => {
      const command = commandForClick(event);
      if (command !== null) onCommand(command);
    };
    const handlePointerDown = (event: PointerEvent) => {
      swipeStart = event.pointerType === "touch" ? { x: event.clientX, y: event.clientY } : null;
    };
    const handlePointerUp = (event: PointerEvent) => {
      if (swipeStart === null || event.pointerType !== "touch") return;
      const deltaX = event.clientX - swipeStart.x;
      const deltaY = event.clientY - swipeStart.y;
      swipeStart = null;
      const isHorizontalSwipe = Math.abs(deltaX) >= SWIPE_MIN_DISTANCE_PX && Math.abs(deltaX) > Math.abs(deltaY);
      if (!isHorizontalSwipe || hasTextSelection()) return;
      onCommand(deltaX < 0 ? "forward" : "back");
    };

    window.addEventListener("keydown", handleKeyDown);
    book?.addEventListener("click", handleClick);
    book?.addEventListener("pointerdown", handlePointerDown);
    book?.addEventListener("pointerup", handlePointerUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      book?.removeEventListener("click", handleClick);
      book?.removeEventListener("pointerdown", handlePointerDown);
      book?.removeEventListener("pointerup", handlePointerUp);
    };
  }, [bookRef, isEnabled, onCommand]);
}
