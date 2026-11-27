import type { MeasuredBlock, PageSlice } from "./paginate";

const CONTAINER_SELECTOR = "[data-flow-container]";
const OMIT_SELECTOR = "[data-book-omit], dialog, script, style, noscript";
const LINE_UNIT_SELECTOR = ".shiki .line, .out-line, .transcript-line";

type UnitKind = "code" | "lines" | "items";

export type FlowBlock = { id: number; element: HTMLElement; unitKind: UnitKind | null; keepWithNext: boolean };

function unitKindOf(element: HTMLElement): UnitKind | null {
  if (element.matches(".code-with-notes")) return "code";
  if (element.matches(".project-file, .output-block, .transcript-block, .project-tree")) return "lines";
  if (element.matches("ul, ol, dl")) return "items";
  return null;
}

function unitsOf(root: HTMLElement, kind: UnitKind): HTMLElement[] {
  if (kind === "items") return [...root.children].filter((child): child is HTMLElement => child instanceof HTMLElement);
  return [...root.querySelectorAll<HTMLElement>(LINE_UNIT_SELECTOR)];
}

function notesOf(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>("li[data-note-range]")];
}

function noteRange(note: HTMLElement): { from: number; to: number } {
  const [from, to] = (note.dataset.noteRange ?? "0-0").split("-").map(Number);
  return { from, to };
}

function stripForBook(clone: HTMLElement): HTMLElement {
  clone.querySelectorAll(OMIT_SELECTOR).forEach((element) => element.remove());
  clone.querySelectorAll("[contenteditable]").forEach((element) => element.removeAttribute("contenteditable"));
  return clone;
}

function cloneForBook(element: HTMLElement): HTMLElement {
  return stripForBook(element.cloneNode(true) as HTMLElement);
}

export function collectFlowBlocks(source: HTMLElement): FlowBlock[] {
  const blocks: FlowBlock[] = [];
  const visit = (container: Element) => {
    for (const child of container.children) {
      if (!(child instanceof HTMLElement) || child.matches(OMIT_SELECTOR)) continue;
      if (child.matches(CONTAINER_SELECTOR)) {
        visit(child);
        continue;
      }
      const id = blocks.length;
      child.dataset.flowId = String(id);
      blocks.push({ id, element: child, unitKind: unitKindOf(child), keepWithNext: /^H[1-6]$/.test(child.tagName) });
    }
  };
  visit(source);
  return blocks;
}

function heightOf(element: HTMLElement): number {
  return element.getBoundingClientRect().height;
}

function measureUnits(block: FlowBlock, wrap: HTMLElement, kind: UnitKind): MeasuredBlock {
  const clone = cloneForBook(block.element);
  const units = unitsOf(clone, kind);
  const unitParent = units[0]?.parentElement ?? null;
  const notes = kind === "code" ? notesOf(clone) : [];
  const notesParent = notes[0]?.parentElement ?? null;
  units.forEach((unit) => unit.remove());
  notes.forEach((note) => note.remove());
  // Every slice of a code block may show the "Line by line" heading, so it belongs to the repeated chrome.
  if (kind === "code" && notes.length > 0) clone.classList.add("is-measuring-notes");
  wrap.append(clone);

  const chromeHeight = heightOf(wrap);
  let previousHeight = chromeHeight;
  const unitHeights = units.map((unit) => {
    unitParent?.append(unit);
    const lineNumber = Number(unit.dataset.line);
    notes.filter((note) => noteRange(note).from === lineNumber).forEach((note) => notesParent?.append(note));
    const totalHeight = heightOf(wrap);
    const unitHeight = totalHeight - previousHeight;
    previousHeight = totalHeight;
    return unitHeight;
  });
  // A note covering lines 2-3 keeps both lines on one page, so no break is allowed between them.
  const canBreakAfter = units.map((unit) => {
    if (kind !== "code") return true;
    const lineNumber = Number(unit.dataset.line);
    return !notes.some((note) => {
      const { from, to } = noteRange(note);
      return from <= lineNumber && lineNumber < to;
    });
  });
  return { id: block.id, kind: "units", chromeHeight, unitHeights, canBreakAfter };
}

export function measureBlocks(blocks: readonly FlowBlock[], measurer: HTMLElement): MeasuredBlock[] {
  return blocks.map((block) => {
    measurer.replaceChildren();
    const wrap = document.createElement("div");
    wrap.className = "flow-wrap";
    measurer.append(wrap);
    if (block.unitKind !== null && unitsOf(block.element, block.unitKind).length > 0) {
      return measureUnits(block, wrap, block.unitKind);
    }
    wrap.append(cloneForBook(block.element));
    return { id: block.id, kind: "atomic", height: heightOf(wrap), keepWithNext: block.keepWithNext };
  });
}

function pruneToSlice(clone: HTMLElement, kind: UnitKind, slice: PageSlice): void {
  const from = slice.from ?? 0;
  const to = slice.to ?? Number.POSITIVE_INFINITY;
  const units = unitsOf(clone, kind);
  const keptLines = new Set<number>();
  units.forEach((unit, index) => {
    const isKept = index >= from && index < to;
    if (!isKept) unit.remove();
    if (isKept && kind === "code") keptLines.add(Number(unit.dataset.line));
  });
  if (kind === "code") {
    notesOf(clone)
      .filter((note) => !keptLines.has(noteRange(note).from))
      .forEach((note) => note.remove());
  }
}

export function renderSlice(block: FlowBlock, slice: PageSlice): HTMLElement {
  const wrap = document.createElement("div");
  wrap.className = "flow-wrap";
  const clone = cloneForBook(block.element);
  if (block.unitKind !== null && slice.from !== null) pruneToSlice(clone, block.unitKind, slice);
  if (slice.isContinuation) clone.dataset.continued = "true";
  if (slice.scale >= 1) {
    wrap.append(clone);
    return wrap;
  }
  const scaler = document.createElement("div");
  scaler.className = "flow-scaler";
  scaler.style.transform = `scale(${slice.scale})`;
  scaler.style.width = `${100 / slice.scale}%`;
  scaler.append(clone);
  wrap.style.height = `${slice.height}px`;
  wrap.append(scaler);
  return wrap;
}
