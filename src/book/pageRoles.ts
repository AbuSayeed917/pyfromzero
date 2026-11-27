import type { TurnState } from "./turns";

export type PageMotion =
  | "leaf-front-forward"
  | "leaf-back-forward"
  | "leaf-front-back"
  | "leaf-back-back"
  | "out"
  | "in"
  | "fade-in";

export type PageRole = { slot: "left" | "right" | "single"; motion: PageMotion | null };

type RoleEntry = [number, PageRole];

function spreadPages(step: number): [number, number] {
  return [step * 2, step * 2 + 1];
}

function restingRoles(step: number, mode: "spread" | "single"): RoleEntry[] {
  if (mode === "single") return [[step, { slot: "single", motion: null }]];
  const [left, right] = spreadPages(step);
  return [
    [left, { slot: "left", motion: null }],
    [right, { slot: "right", motion: null }],
  ];
}

function turningSpreadRoles(from: number, to: number, direction: "forward" | "back"): RoleEntry[] {
  const [fromLeft, fromRight] = spreadPages(from);
  const [toLeft, toRight] = spreadPages(to);
  if (direction === "forward") {
    return [
      [fromLeft, { slot: "left", motion: null }],
      [fromRight, { slot: "right", motion: "leaf-front-forward" }],
      [toLeft, { slot: "left", motion: "leaf-back-forward" }],
      [toRight, { slot: "right", motion: null }],
    ];
  }
  return [
    [toLeft, { slot: "left", motion: null }],
    [toRight, { slot: "right", motion: "leaf-back-back" }],
    [fromLeft, { slot: "left", motion: "leaf-front-back" }],
    [fromRight, { slot: "right", motion: null }],
  ];
}

function turningSingleRoles(from: number, to: number, direction: "forward" | "back"): RoleEntry[] {
  if (direction === "forward") {
    return [
      [from, { slot: "single", motion: "out" }],
      [to, { slot: "single", motion: null }],
    ];
  }
  return [
    [from, { slot: "single", motion: null }],
    [to, { slot: "single", motion: "in" }],
  ];
}

export function pageRoles(
  state: TurnState,
  mode: "spread" | "single",
  pageCount: number,
  isReducedMotion: boolean,
): Map<number, PageRole> {
  const { turning } = state;
  let entries: RoleEntry[];
  if (turning === null) {
    entries = restingRoles(state.position, mode);
  } else if (isReducedMotion) {
    entries = restingRoles(turning.to, mode).map(([index, role]) => [index, { ...role, motion: "fade-in" }]);
  } else if (mode === "spread") {
    entries = turningSpreadRoles(turning.from, turning.to, turning.direction);
  } else {
    entries = turningSingleRoles(turning.from, turning.to, turning.direction);
  }
  // At rest only real pages show. During a turn, indexes outside the lesson stand for the neighbouring
  // lesson's pages, which the book fills in, so they are kept.
  const isResting = turning === null;
  // A spread always has two sides; a lesson with an odd page count ends with a blank right page.
  const restingLimit = mode === "spread" ? pageCount + (pageCount % 2) : pageCount;
  return new Map(isResting ? entries.filter(([index]) => index >= 0 && index < restingLimit) : entries);
}
