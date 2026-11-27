export type PageSize = { name: "regular" | "compact"; width: number; height: number; contentHeight: number; gutter: number };

export const REGULAR_PAGE: PageSize = { name: "regular", width: 560, height: 792, contentHeight: 688, gutter: 56 };
// Phones get a smaller sheet so text stays full size; a 560px page would have to shrink to half size on a 390px screen.
export const COMPACT_PAGE: PageSize = { name: "compact", width: 380, height: 700, contentHeight: 624, gutter: 6 };

export const COMPACT_BELOW_WIDTH = 600;
export const SPREAD_MIN_WIDTH = 960;
export const MAX_SCALE = 1.5;
// Space for the header above the book and the bar below it.
export const VERTICAL_CHROME = 150;

export type BookLayout = { mode: "spread" | "single"; scale: number; bookWidth: number; pageSize: PageSize };

export function computeBookLayout(viewportWidth: number, viewportHeight: number): BookLayout {
  const deskHeight = viewportHeight - VERTICAL_CHROME;
  const pageSize = viewportWidth < COMPACT_BELOW_WIDTH ? COMPACT_PAGE : REGULAR_PAGE;
  const isSpread = viewportWidth >= SPREAD_MIN_WIDTH && viewportWidth > deskHeight;
  const bookWidth = isSpread ? pageSize.width * 2 : pageSize.width;
  const availableWidth = viewportWidth - pageSize.gutter * 2;
  const scale = Math.min(availableWidth / bookWidth, deskHeight / pageSize.height, MAX_SCALE);
  return { mode: isSpread ? "spread" : "single", scale: Math.max(scale, 0.3), bookWidth, pageSize };
}
