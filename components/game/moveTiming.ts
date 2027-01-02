const MIN_DURATION_MS = 240;
const BASE_DURATION_MS = 150;
const STEP_DURATION_MS = 110;
const MAX_DURATION_MS = 640;

/** How long a checker takes to slide the given number of squares. */
export const getMoveSlideDurationMs = (steps: number): number =>
  Math.min(MAX_DURATION_MS, Math.max(MIN_DURATION_MS, BASE_DURATION_MS + steps * STEP_DURATION_MS));
