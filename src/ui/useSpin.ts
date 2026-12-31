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
