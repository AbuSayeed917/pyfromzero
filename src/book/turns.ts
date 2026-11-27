export type TurnDirection = "forward" | "back";

export type TurnState = {
  position: number;
  turning: { direction: TurnDirection; from: number; to: number } | null;
  queue: readonly TurnDirection[];
  exit: "next" | "previous" | null;
};

export type TurnAction =
  | { type: "request"; direction: TurnDirection }
  | { type: "finished" }
  | { type: "jump"; to: number };

const MAX_QUEUED_TURNS = 2;

export function initialTurnState(position: number): TurnState {
  return { position, turning: null, queue: [], exit: null };
}

function clamp(value: number, stepCount: number): number {
  return Math.min(Math.max(value, 0), Math.max(stepCount - 1, 0));
}

function startTurn(state: TurnState, direction: TurnDirection, stepCount: number): TurnState {
  const target = state.position + (direction === "forward" ? 1 : -1);
  if (target < 0) return { ...state, queue: [], exit: "previous" };
  if (target >= stepCount) return { ...state, queue: [], exit: "next" };
  return { ...state, turning: { direction, from: state.position, to: target } };
}

export function reduceTurn(state: TurnState, action: TurnAction, stepCount: number): TurnState {
  if (action.type === "jump") return initialTurnState(clamp(action.to, stepCount));

  if (action.type === "request") {
    if (state.exit !== null) return state;
    if (state.turning === null) return startTurn(state, action.direction, stepCount);
    if (state.queue.length >= MAX_QUEUED_TURNS) return state;
    return { ...state, queue: [...state.queue, action.direction] };
  }

  if (state.turning === null) return state;
  const arrived: TurnState = { ...state, position: state.turning.to, turning: null };
  const [nextDirection, ...remainingQueue] = state.queue;
  if (nextDirection === undefined) return arrived;
  return startTurn({ ...arrived, queue: remainingQueue }, nextDirection, stepCount);
}
