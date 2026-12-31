/** Zoom goes in whole steps, so a button can tell when there is nowhere left to go. 0 is how the view opens. */
export const CLOSEST = 3
export const FARTHEST = -2

const STEP = 1.25

/** One step in (1) or out (-1) from a level, held at the two ends. */
export function zoomTo(level: number, by: -1 | 1): number {
  return Math.min(CLOSEST, Math.max(FARTHEST, level + by))
}

/** How far the camera sits from what it looks at, given how far it sits when the view opens. */
export function zoomDistance(opens: number, level: number): number {
  return opens / STEP ** level
}
