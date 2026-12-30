import { describe, expect, it } from 'vitest'
import { boxesOverlap, insideVessel, supportShare } from './geometry'
import { vesselById } from '../catalogue/vessels'
import type { Placement } from './types'

const at = (x: number, y: number, z: number, w: number, d: number, h: number): Placement => ({ itemId: 'a', unit: 0, x, y, z, w, d, h })

describe('boxesOverlap', () => {
  it('is true when two boxes share space', () => {
    expect(boxesOverlap(at(0, 0, 0, 100, 100, 100), at(50, 50, 50, 100, 100, 100))).toBe(true)
  })
  it('is false when they only touch faces', () => {
    expect(boxesOverlap(at(0, 0, 0, 100, 100, 100), at(100, 0, 0, 100, 100, 100))).toBe(false)
  })
})

describe('insideVessel', () => {
  const barrel = vesselById('barrel-55')
  it('accepts a box centred on the barrel floor', () => {
    expect(insideVessel(at(-100, -100, 0, 200, 200, 200), barrel)).toBe(true)
  })
  it('rejects a box whose corner crosses the barrel wall', () => {
    expect(insideVessel(at(100, 100, 0, 200, 200, 200), barrel)).toBe(false)
  })
  it('rejects a box that pokes above the rim', () => {
    expect(insideVessel(at(-50, -50, 800, 100, 100, 100), barrel)).toBe(false)
  })
  it('checks a rectangular box against its walls', () => {
    const box = vesselById('box-eo')
    expect(insideVessel(at(0, 0, 0, 762, 432, 432), box)).toBe(true)
    expect(insideVessel(at(10, 0, 0, 762, 432, 432), box)).toBe(false)
  })
})

describe('supportShare', () => {
  it('is 1 on the floor', () => {
    expect(supportShare(at(0, 0, 0, 100, 100, 100), [])).toBe(1)
  })
  it('is the share of the base resting on tops at the same height', () => {
    const below = at(0, 0, 0, 100, 100, 100)
    expect(supportShare(at(50, 0, 100, 100, 100, 100), [below])).toBe(0.5)
  })
  it('ignores tops at a different height', () => {
    const below = at(0, 0, 0, 100, 100, 60)
    expect(supportShare(at(0, 0, 100, 100, 100, 100), [below])).toBe(0)
  })
})
