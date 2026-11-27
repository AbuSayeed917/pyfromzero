import { BASE_PATH } from "@/siteConfig";
import { collectFlowBlocks, measureBlocks, renderSlice } from "./flowBlocks";
import { paginate } from "./paginate";

export type NeighbourLesson = { href: string; title: string; runningHeadRight: string };

export type NeighbourPages = { pageCount: number; pages: ReadonlyMap<number, readonly HTMLElement[]> };

type Wanted = "first" | "last";

const cache = new Map<string, Promise<NeighbourPages>>();

function wantedPageIndexes(wanted: Wanted, pageCount: number, mode: "spread" | "single"): number[] {
  if (wanted === "first") return mode === "spread" ? [0, 1] : [0];
  if (mode === "single") return [pageCount - 1];
  const lastSpreadLeft = (Math.ceil(pageCount / 2) - 1) * 2;
  return [lastSpreadLeft, lastSpreadLeft + 1];
}

async function fetchLessonSource(href: string): Promise<HTMLElement> {
  const response = await fetch(`${BASE_PATH}${href}/`);
  if (!response.ok) throw new Error(`Fetching ${href} failed with HTTP ${response.status}`);
  const parsed = new DOMParser().parseFromString(await response.text(), "text/html");
  const source = parsed.querySelector<HTMLElement>(".flip-source");
  if (!source) throw new Error(`${href} has no lesson source to lay out`);
  return document.importNode(source, true);
}

// The neighbouring lesson is cut with exactly the same code and page size as this one, so the page on the
// back of a turning leaf is identical to the page the reader lands on.
async function cutNeighbour(href: string, measurer: HTMLElement, contentHeight: number, wanted: Wanted, mode: "spread" | "single"): Promise<NeighbourPages> {
  const source = await fetchLessonSource(href);
  const blocks = collectFlowBlocks(source);
  const pages = paginate(measureBlocks(blocks, measurer), contentHeight);
  measurer.replaceChildren();
  const rendered = wantedPageIndexes(wanted, pages.length, mode)
    .filter((index) => index >= 0 && index < pages.length)
    .map((index): [number, HTMLElement[]] => [index, pages[index].slices.map((slice) => renderSlice(blocks[slice.blockId], slice))]);
  return { pageCount: pages.length, pages: new Map(rendered) };
}

export function loadNeighbourPages(
  href: string,
  measurer: HTMLElement,
  contentHeight: number,
  wanted: Wanted,
  mode: "spread" | "single",
): Promise<NeighbourPages> {
  const key = `${href}|${contentHeight}|${wanted}|${mode}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const loading = cutNeighbour(href, measurer, contentHeight, wanted, mode);
  cache.set(key, loading);
  loading.catch(() => cache.delete(key));
  return loading;
}
