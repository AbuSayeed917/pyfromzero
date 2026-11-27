"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

type ArrowKeyNavigationProps = { previousHref: string | null; nextHref: string | null };

function isTypingTarget(element: Element | null): boolean {
  if (!element) return false;
  const isFormField = element.tagName === "INPUT" || element.tagName === "TEXTAREA" || element.tagName === "SELECT";
  return isFormField || (element as HTMLElement).isContentEditable;
}

export function ArrowKeyNavigation({ previousHref, nextHref }: ArrowKeyNavigationProps) {
  const router = useRouter();

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const hasModifier = event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;
      if (hasModifier || event.defaultPrevented || isTypingTarget(document.activeElement)) return;
      const isOpenDialog = document.querySelector("dialog[open]") !== null;
      // In book view the flipbook owns the arrow keys and turns pages instead.
      const isBookShown = document.querySelector('.flipbook[data-view="book"][data-state="ready"]') !== null;
      if (isOpenDialog || isBookShown) return;

      const targetHref = event.key === "ArrowLeft" ? previousHref : event.key === "ArrowRight" ? nextHref : null;
      if (targetHref === null) return;
      event.preventDefault();
      router.push(targetHref);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [previousHref, nextHref, router]);

  return null;
}
