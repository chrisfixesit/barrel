import { useState } from 'react'

export type Spin = { turning: boolean; toggle(): void; stop(): void }

/**
 * Whether the view is turning by itself. It starts turning where that is wanted,
 * unless the person has asked their device for less motion; then it waits for play.
 * Turning the view by hand stops it, and only play starts it again.
 */
export function useSpin(wanted: boolean): Spin {
  const [turning, setTurning] = useState(
    () => wanted && !(typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches),
  )
  return { turning, toggle: () => setTurning((now) => !now), stop: () => setTurning(false) }
}

/** One full turn takes this long, on any screen. */
const TURN_SECONDS = 20

/**
 * How far to turn, in radians, for the time since the last frame. Counted in time,
 * so a screen that draws more often does not turn faster. A long gap, as when
 * drawing picks up after being off screen, counts as a short one so the view does not jump.
 */
export function spinStep(secondsSinceLastFrame: number): number {
  return (Math.min(secondsSinceLastFrame, 0.1) / TURN_SECONDS) * Math.PI * 2
}
