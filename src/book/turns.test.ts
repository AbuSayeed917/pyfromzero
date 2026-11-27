import { describe, expect, it } from "vitest";
import { initialTurnState, reduceTurn, type TurnState } from "./turns";

const STEPS = 4;

function request(state: TurnState, direction: "forward" | "back"): TurnState {
  return reduceTurn(state, { type: "request", direction }, STEPS);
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

    const state = reduceTurn(queued, { type: "finished" }, STEPS);

    expect(state.position).toBe(1);
    expect(state.turning).toEqual({ direction: "forward", from: 1, to: 2 });
    expect(state.queue).toEqual([]);
  });

  it("asks to leave the lesson when turning past either end", () => {
    expect(request(initialTurnState(STEPS - 1), "forward").exit).toBe("next");
    expect(request(initialTurnState(0), "back").exit).toBe("previous");
  });

  it("jumps straight to a page and clears any turns", () => {
    const busy = request(request(initialTurnState(0), "forward"), "forward");

    const state = reduceTurn(busy, { type: "jump", to: 9 }, STEPS);

    expect(state).toEqual({ position: STEPS - 1, turning: null, queue: [], exit: null });
  });
});
