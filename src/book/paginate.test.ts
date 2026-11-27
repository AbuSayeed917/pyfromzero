import { describe, expect, it } from "vitest";
import { paginate, type MeasuredBlock } from "./paginate";

const PAGE_HEIGHT = 792;

function atomic(id: number, height: number, keepWithNext = false): MeasuredBlock {
  return { id, kind: "atomic", height, keepWithNext };
}

function pageBlockIds(pages: ReturnType<typeof paginate>): number[][] {
  return pages.map((page) => page.slices.map((slice) => slice.blockId));
}

describe("paginate", () => {
  it("fills pages greedily with whole blocks", () => {
    const blocks = [atomic(0, 300), atomic(1, 300), atomic(2, 300)];

    const pages = paginate(blocks, PAGE_HEIGHT);

    expect(pageBlockIds(pages)).toEqual([[0, 1], [2]]);
  });

  it("never leaves a heading as the last thing on a page", () => {
    const blocks = [atomic(0, 740), atomic(1, 40, true), atomic(2, 200)];

    const pages = paginate(blocks, PAGE_HEIGHT);

    expect(pageBlockIds(pages)).toEqual([[0], [1, 2]]);
  });

  it("splits a code block only where breaking is allowed and marks the continuation", () => {
    const code: MeasuredBlock = {
      id: 0,
      kind: "units",
      chromeHeight: 30,
      unitHeights: Array.from({ length: 10 }, () => 20),
      canBreakAfter: [true, true, true, true, false, true, true, true, true, true],
    };
    const blocks: MeasuredBlock[] = [atomic(0, 650), { ...code, id: 1 }];

    const pages = paginate(blocks, PAGE_HEIGHT);

    const [first, second] = pages.flatMap((page) => page.slices.filter((slice) => slice.blockId === 1));
    expect(first).toMatchObject({ from: 0, to: 4, isContinuation: false });
    expect(second).toMatchObject({ from: 4, to: 10, isContinuation: true });
  });

  it("scales a block taller than a page to fit on a page of its own", () => {
    const blocks = [atomic(0, 100), atomic(1, 1200), atomic(2, 100)];

    const pages = paginate(blocks, PAGE_HEIGHT);

    expect(pageBlockIds(pages)).toEqual([[0], [1], [2]]);
    expect(pages[1].slices[0].scale).toBeCloseTo(PAGE_HEIGHT / 1200, 3);
  });

  it("covers every block in order and every unit exactly once", () => {
    const blocks: MeasuredBlock[] = [
      atomic(0, 200),
      { id: 1, kind: "units", chromeHeight: 10, unitHeights: Array.from({ length: 80 }, () => 24), canBreakAfter: Array.from({ length: 80 }, () => true) },
      atomic(2, 50, true),
      atomic(3, 300),
    ];

    const pages = paginate(blocks, PAGE_HEIGHT);

    const slices = pages.flatMap((page) => page.slices);
    expect([...new Set(slices.map((slice) => slice.blockId))]).toEqual([0, 1, 2, 3]);
    const codeUnits = slices.filter((slice) => slice.blockId === 1).flatMap((slice) => Array.from({ length: (slice.to ?? 0) - (slice.from ?? 0) }, (_, offset) => (slice.from ?? 0) + offset));
    expect(codeUnits).toEqual(Array.from({ length: 80 }, (_, index) => index));
  });

  it("returns no pages for no blocks", () => {
    expect(paginate([], PAGE_HEIGHT)).toEqual([]);
  });
});
