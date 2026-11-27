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

export type TurnBounds = { stepCount: number; hasNext: boolean; hasPrevious: boolean };

const MAX_QUEUED_TURNS = 2;

export function initialTurnState(position: number): TurnState {
  return { position, turning: null, queue: [], exit: null };
}

function clamp(value: number, stepCount: number): number {
  return Math.min(Math.max(value, 0), Math.max(stepCount - 1, 0));
}

// Turning past either end still plays a real turn: the step just outside the lesson is the neighbouring
// lesson's first (or last) spread, and the lesson is left only once that turn has finished.
function startTurn(state: TurnState, direction: TurnDirection, bounds: TurnBounds): TurnState {
  const target = state.position + (direction === "forward" ? 1 : -1);
  const isPastStart = target < 0;
  const isPastEnd = target >= bounds.stepCount;
  if ((isPastStart && !bounds.hasPrevious) || (isPastEnd && !bounds.hasNext)) return { ...state, queue: [] };
  return { ...state, turning: { direction, from: state.position, to: target } };
}

export function reduceTurn(state: TurnState, action: TurnAction, bounds: TurnBounds): TurnState {
  if (action.type === "jump") return initialTurnState(clamp(action.to, bounds.stepCount));

  if (action.type === "request") {
    if (state.exit !== null) return state;
    if (state.turning === null) return startTurn(state, action.direction, bounds);
    if (state.queue.length >= MAX_QUEUED_TURNS) return state;
    return { ...state, queue: [...state.queue, action.direction] };
  }

  if (state.turning === null) return state;
  const { to } = state.turning;
  if (to < 0) return { ...state, turning: null, queue: [], exit: "previous" };
  if (to >= bounds.stepCount) return { ...state, turning: null, queue: [], exit: "next" };
  const arrived: TurnState = { ...state, position: to, turning: null };
  const [nextDirection, ...remainingQueue] = state.queue;
  if (nextDirection === undefined) return arrived;
  return startTurn({ ...arrived, queue: remainingQueue }, nextDirection, bounds);
}
