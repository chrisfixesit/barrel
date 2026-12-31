import { describe, expect, it } from 'vitest'
import { CLOSEST, FARTHEST, zoomDistance, zoomTo } from './zoom'

describe('zoom', () => {
  it('starts where the view opens', () => {
    expect(zoomDistance(4, 0)).toBe(4)
  })

  it('comes closer with each step in, and backs off with each step out', () => {
    expect(zoomDistance(4, 1)).toBeLessThan(4)
    expect(zoomDistance(4, 2)).toBeLessThan(zoomDistance(4, 1))
    expect(zoomDistance(4, -1)).toBeGreaterThan(4)
  })

  it('undoes a step in with a step out', () => {
    expect(zoomTo(zoomTo(0, 1), -1)).toBe(0)
  })

  it('stops at the closest and the farthest step', () => {
    expect(zoomTo(CLOSEST, 1)).toBe(CLOSEST)
    expect(zoomTo(FARTHEST, -1)).toBe(FARTHEST)
  })

  it('stays inside the distances the camera is allowed', () => {
    // PackView lets the camera sit between 0.5 and 1.8 times its base distance, and opens at about 1.1 times.
    const opens = Math.hypot(0.72, 0.42, 0.72)
    expect(zoomDistance(opens, CLOSEST)).toBeGreaterThanOrEqual(0.5)
    expect(zoomDistance(opens, FARTHEST)).toBeLessThanOrEqual(1.8)
  })
})
