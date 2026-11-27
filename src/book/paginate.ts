export type MeasuredBlock =
  | { id: number; kind: "atomic"; height: number; keepWithNext: boolean }
  | {
      id: number;
      kind: "units";
      chromeHeight: number;
      unitHeights: readonly number[];
      canBreakAfter: readonly boolean[];
    };

export type PageSlice = {
  blockId: number;
  from: number | null;
  to: number | null;
  isContinuation: boolean;
  scale: number;
  height: number;
};

export type BookPage = { slices: PageSlice[] };

const MIN_UNITS_PER_SIDE = 3;
// A block may shrink this far to stay on the same page as its heading; beyond that it moves on.
const MIN_FIT_SCALE = 0.8;

type PageBuilder = { pages: BookPage[]; current: PageSlice[]; usedHeight: number; isHeadingOnly: boolean };

function sum(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

function startNewPage(builder: PageBuilder): PageBuilder {
  if (builder.current.length === 0) return builder;
  return { pages: [...builder.pages, { slices: builder.current }], current: [], usedHeight: 0, isHeadingOnly: false };
}

function addSlice(builder: PageBuilder, slice: Omit<PageSlice, "height">, height: number, isHeading = false): PageBuilder {
  const isHeadingOnly = (builder.current.length === 0 || builder.isHeadingOnly) && isHeading;
  return {
    ...builder,
    current: [...builder.current, { ...slice, height }],
    usedHeight: builder.usedHeight + height,
    isHeadingOnly,
  };
}

function shrinkScaleUnderHeading(builder: PageBuilder, blockHeight: number, pageHeight: number): number | null {
  if (!builder.isHeadingOnly) return null;
  const remaining = pageHeight - builder.usedHeight;
  const scale = remaining / blockHeight;
  return scale >= MIN_FIT_SCALE && scale < 1 ? scale : null;
}

function smallestFirstPiece(block: MeasuredBlock | undefined): number {
  if (!block) return 0;
  if (block.kind === "atomic") return block.height;
  const unitCount = block.unitHeights.length;
  const firstBreak = block.canBreakAfter.findIndex(
    (isAllowed, index) => isAllowed && index + 1 >= MIN_UNITS_PER_SIDE && unitCount - (index + 1) >= MIN_UNITS_PER_SIDE,
  );
  const lastUnit = firstBreak === -1 ? unitCount - 1 : firstBreak;
  return block.chromeHeight + sum(block.unitHeights.slice(0, lastUnit + 1));
}

function placeAtomic(builder: PageBuilder, block: Extract<MeasuredBlock, { kind: "atomic" }>, next: MeasuredBlock | undefined, pageHeight: number): PageBuilder {
  const neededHeight = block.keepWithNext ? block.height + smallestFirstPiece(next) : block.height;
  const isFittingHere = builder.usedHeight + Math.min(neededHeight, pageHeight) <= pageHeight;
  const shrinkScale = isFittingHere ? null : shrinkScaleUnderHeading(builder, block.height, pageHeight);
  if (shrinkScale !== null) {
    const shrunk = { blockId: block.id, from: null, to: null, isContinuation: false, scale: shrinkScale };
    return startNewPage(addSlice(builder, shrunk, pageHeight - builder.usedHeight));
  }
  const ready = isFittingHere ? builder : startNewPage(builder);
  const scale = block.height > pageHeight ? pageHeight / block.height : 1;
  const placed = addSlice(
    ready,
    { blockId: block.id, from: null, to: null, isContinuation: false, scale },
    Math.min(block.height, pageHeight),
    block.keepWithNext,
  );
  return scale < 1 ? startNewPage(placed) : placed;
}

// Returns the end index (exclusive) of the longest run from `start` that fits `availableHeight`
// and ends at an allowed break, or `start` when nothing fits.
function longestFittingRun(
  block: Extract<MeasuredBlock, { kind: "units" }>,
  start: number,
  availableHeight: number,
  minUnitsPerSide = MIN_UNITS_PER_SIDE,
): number {
  let runHeight = 0;
  let bestEnd = start;
  for (let index = start; index < block.unitHeights.length; index += 1) {
    runHeight += block.unitHeights[index];
    if (runHeight > availableHeight) break;
    const isLastUnit = index === block.unitHeights.length - 1;
    const end = index + 1;
    // Typesetting widows and orphans: a split must leave at least MIN_UNITS_PER_SIDE lines on each page.
    const hasEnoughBefore = end - start >= minUnitsPerSide;
    const hasEnoughAfter = block.unitHeights.length - end >= minUnitsPerSide;
    if (isLastUnit || (block.canBreakAfter[index] && hasEnoughBefore && hasEnoughAfter)) bestEnd = end;
  }
  return bestEnd;
}

function firstForcedRunEnd(block: Extract<MeasuredBlock, { kind: "units" }>, start: number): number {
  const breakIndex = block.canBreakAfter.findIndex((isAllowed, index) => index >= start && isAllowed);
  return breakIndex === -1 ? block.unitHeights.length : breakIndex + 1;
}

function placeUnits(initial: PageBuilder, block: Extract<MeasuredBlock, { kind: "units" }>, pageHeight: number): PageBuilder {
  let builder = initial;
  let start = 0;
  while (start < block.unitHeights.length) {
    const available = pageHeight - builder.usedHeight - block.chromeHeight;
    const isTallerThanPage = block.chromeHeight + sum(block.unitHeights.slice(start)) > pageHeight;
    // A block that must split anyway may start under its heading even if that leaves fewer than three lines there.
    const minUnitsPerSide = builder.isHeadingOnly && isTallerThanPage ? 1 : MIN_UNITS_PER_SIDE;
    const end = longestFittingRun(block, start, available, minUnitsPerSide);
    const isContinuation = start > 0;
    if (end > start) {
      const height = block.chromeHeight + sum(block.unitHeights.slice(start, end));
      builder = addSlice(builder, { blockId: block.id, from: start, to: end, isContinuation, scale: 1 }, height);
      start = end;
      if (start < block.unitHeights.length) builder = startNewPage(builder);
      continue;
    }
    const wholeHeight = block.chromeHeight + sum(block.unitHeights.slice(start));
    const shrinkScale = start === 0 ? shrinkScaleUnderHeading(builder, wholeHeight, pageHeight) : null;
    if (shrinkScale !== null) {
      const remaining = pageHeight - builder.usedHeight;
      builder = startNewPage(
        addSlice(builder, { blockId: block.id, from: 0, to: block.unitHeights.length, isContinuation: false, scale: shrinkScale }, remaining),
      );
      start = block.unitHeights.length;
      continue;
    }
    if (builder.current.length > 0) {
      builder = startNewPage(builder);
      continue;
    }
    const forcedEnd = firstForcedRunEnd(block, start);
    const forcedHeight = block.chromeHeight + sum(block.unitHeights.slice(start, forcedEnd));
    builder = addSlice(builder, { blockId: block.id, from: start, to: forcedEnd, isContinuation, scale: pageHeight / forcedHeight }, pageHeight);
    builder = startNewPage(builder);
    start = forcedEnd;
  }
  return builder;
}

export function paginate(blocks: readonly MeasuredBlock[], pageHeight: number): BookPage[] {
  const finalBuilder = blocks.reduce<PageBuilder>(
    (builder, block, index) =>
      block.kind === "atomic" ? placeAtomic(builder, block, blocks[index + 1], pageHeight) : placeUnits(builder, block, pageHeight),
    { pages: [], current: [], usedHeight: 0, isHeadingOnly: false },
  );
  return startNewPage(finalBuilder).pages;
}
