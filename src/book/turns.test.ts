import { describe, expect, it } from "vitest";
import { initialTurnState, reduceTurn, type TurnBounds, type TurnState } from "./turns";

const BOUNDS: TurnBounds = { stepCount: 4, hasNext: true, hasPrevious: true };

function request(state: TurnState, direction: "forward" | "back", bounds: TurnBounds = BOUNDS): TurnState {
  return reduceTurn(state, { type: "request", direction }, bounds);
}

function finish(state: TurnState, bounds: TurnBounds = BOUNDS): TurnState {
  return reduceTurn(state, { type: "finished" }, bounds);
}

describe("reduceTurn", () => {
  it("starts a turn when idle", () => {
    const state = request(initialTurnState(0), "forward");

    expect(state.turning).toEqual({ direction: "forward", from: 0, to: 1 });
    expect(state.position).toBe(0);
  });

  it("queues at most two more turns and drops the rest", () => {
    let state = request(initialTurnState(0), "forward");

    state = request(state, "forward");
    state = request(state, "forward");
    state = request(state, "forward");

    expect(state.queue).toEqual(["forward", "forward"]);
  });

  it("finishing a turn moves on and starts the next queued turn", () => {
    const queued = request(request(initialTurnState(0), "forward"), "forward");

    const state = finish(queued);

    expect(state.position).toBe(1);
    expect(state.turning).toEqual({ direction: "forward", from: 1, to: 2 });
    expect(state.queue).toEqual([]);
  });

  it("turns onto the next lesson's first spread, and only leaves once the turn has finished", () => {
    const turning = request(initialTurnState(3), "forward");

    expect(turning.turning).toEqual({ direction: "forward", from: 3, to: 4 });
    expect(turning.exit).toBeNull();
    expect(finish(turning).exit).toBe("next");
  });

  it("turns back onto the previous lesson's last spread, then leaves", () => {
    const turning = request(initialTurnState(0), "back");

    expect(turning.turning).toEqual({ direction: "back", from: 0, to: -1 });
    expect(finish(turning).exit).toBe("previous");
  });

  it("does nothing at the very start or end of the book", () => {
    const atStart = request(initialTurnState(0), "back", { ...BOUNDS, hasPrevious: false });
    const atEnd = request(initialTurnState(3), "forward", { ...BOUNDS, hasNext: false });

    expect(atStart).toEqual(initialTurnState(0));
    expect(atEnd).toEqual(initialTurnState(3));
  });

  it("drops queued turns once a turn leaves the lesson", () => {
    const queued = request(request(initialTurnState(3), "forward"), "forward");

    expect(finish(queued)).toMatchObject({ exit: "next", turning: null, queue: [] });
  });

  it("jumps straight to a page and clears any turns", () => {
    const busy = request(request(initialTurnState(0), "forward"), "forward");

    const state = reduceTurn(busy, { type: "jump", to: 9 }, BOUNDS);

    expect(state).toEqual({ position: 3, turning: null, queue: [], exit: null });
  });
});
