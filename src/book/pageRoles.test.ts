import { describe, expect, it } from "vitest";
import { pageRoles } from "./pageRoles";
import { initialTurnState, type TurnState } from "./turns";

function turning(direction: "forward" | "back", from: number, to: number): TurnState {
  return { position: from, turning: { direction, from, to }, queue: [], exit: null };
}

describe("pageRoles", () => {
  it("shows the two pages of a resting spread", () => {
    const roles = pageRoles(initialTurnState(1), "spread", 6, false);

    expect(Object.fromEntries(roles)).toEqual({ 2: { slot: "left", motion: null }, 3: { slot: "right", motion: null } });
  });

  it("turning forward lifts the right page, whose back is the next left page", () => {
    const roles = pageRoles(turning("forward", 0, 1), "spread", 6, false);

    expect(Object.fromEntries(roles)).toEqual({
      0: { slot: "left", motion: null },
      1: { slot: "right", motion: "leaf-front-forward" },
      2: { slot: "left", motion: "leaf-back-forward" },
      3: { slot: "right", motion: null },
    });
  });

  it("turning back lifts the left page, whose back is the previous right page", () => {
    const roles = pageRoles(turning("back", 1, 0), "spread", 6, false);

    expect(Object.fromEntries(roles)).toEqual({
      0: { slot: "left", motion: null },
      1: { slot: "right", motion: "leaf-back-back" },
      2: { slot: "left", motion: "leaf-front-back" },
      3: { slot: "right", motion: null },
    });
  });

  it("on one page, the current page swings away over the next", () => {
    const roles = pageRoles(turning("forward", 2, 3), "single", 6, false);

    expect(Object.fromEntries(roles)).toEqual({ 2: { slot: "single", motion: "out" }, 3: { slot: "single", motion: null } });
  });

  it("with reduced motion, only the destination pages show, fading in", () => {
    const roles = pageRoles(turning("forward", 0, 1), "spread", 6, true);

    expect(Object.fromEntries(roles)).toEqual({ 2: { slot: "left", motion: "fade-in" }, 3: { slot: "right", motion: "fade-in" } });
  });

  it("shows a blank right page when a lesson ends on a left page, like a printed book", () => {
    const roles = pageRoles(initialTurnState(2), "spread", 5, false);

    expect(Object.fromEntries(roles)).toEqual({ 4: { slot: "left", motion: null }, 5: { slot: "right", motion: null } });
  });
});

describe("turning into a neighbouring lesson", () => {
  it("keeps the pages beyond the last page, so the next lesson can show through", () => {
    const roles = pageRoles(turning("forward", 2, 3), "spread", 6, false);

    expect(Object.fromEntries(roles)).toEqual({
      4: { slot: "left", motion: null },
      5: { slot: "right", motion: "leaf-front-forward" },
      6: { slot: "left", motion: "leaf-back-forward" },
      7: { slot: "right", motion: null },
    });
  });

  it("keeps pages before the first page when turning back into the previous lesson", () => {
    const roles = pageRoles(turning("back", 0, -1), "single", 3, false);

    expect(Object.fromEntries(roles)).toEqual({ 0: { slot: "single", motion: null }, [-1]: { slot: "single", motion: "in" } });
  });
});
