import { describe, expect, it } from 'vitest'
import { placeRigid } from './heightmap'
import { boxesOverlap, insideVessel, supportShare } from './geometry'
import { rigid } from './testkit'
import { vesselById } from '../catalogue/vessels'

// Sizes are multiples of GRID_STEP so the grid and the helpers agree exactly.
const barrel = vesselById('barrel-55')
const boxE = vesselById('box-e')

describe('placeRigid in a barrel', () => {
  it('places one box on the floor inside the wall', () => {
    const { placed, leftOut } = placeRigid(barrel, [rigid('cube', 200, 200, 200)])
    expect(leftOut).toEqual([])
    expect(placed).toHaveLength(1)
    expect(placed[0].z).toBe(0)
    expect(insideVessel(placed[0], barrel)).toBe(true)
  })

  it('stands a long item on end', () => {
    const { placed } = placeRigid(barrel, [rigid('pole', 600, 100, 100)])
    expect(placed).toHaveLength(1)
    expect(placed[0].h).toBe(600)
  })

  it('turns a slab on edge', () => {
    const { placed } = placeRigid(barrel, [rigid('slab', 420, 420, 100)])
    expect(placed).toHaveLength(1)
    expect(placed[0].h).toBe(420)
  })

  it('rejects what cannot fit any way', () => {
    const { placed, leftOut } = placeRigid(barrel, [rigid('long', 900, 100, 100), rigid('wide', 600, 600, 100)])
    expect(placed).toEqual([])
    expect(leftOut.map((l) => [l.itemId, l.reason])).toEqual([['wide', 'too-big'], ['long', 'too-big']])
  })

  it('never overlaps or pokes out', () => {
    const { placed, leftOut } = placeRigid(barrel, [rigid('brick', 160, 100, 120, 30)])
    expect(placed.length + leftOut.length).toBe(30)
    expect(placed.length).toBeGreaterThan(10)
    for (const p of placed) expect(insideVessel(p, barrel)).toBe(true)
    for (let i = 0; i < placed.length; i++)
      for (let j = i + 1; j < placed.length; j++) expect(boxesOverlap(placed[i], placed[j])).toBe(false)
  })

  it('stacks only on support', () => {
    const { placed } = placeRigid(barrel, [rigid('brick', 160, 100, 120, 30)])
    const raised = placed.filter((p) => p.z > 0)
    expect(raised.length).toBeGreaterThan(0)
    for (const p of raised) expect(supportShare(p, placed)).toBeGreaterThanOrEqual(0.6)
  })

  it('is repeatable', () => {
    const items = [rigid('brick', 160, 100, 120, 30), rigid('cube', 200, 200, 200, 4)]
    expect(placeRigid(barrel, items)).toEqual(placeRigid(barrel, items))
  })

  it('reports no-space when the barrel is full', () => {
    const { placed, leftOut } = placeRigid(barrel, [rigid('cube', 200, 200, 200, 200)])
    expect(placed.length).toBeGreaterThan(0)
    expect(leftOut.length).toBe(200 - placed.length)
    expect(leftOut.every((l) => l.reason === 'no-space')).toBe(true)
  })
})

describe('placeRigid in a box', () => {
  it('fills a box with one large item', () => {
    const { placed, leftOut } = placeRigid(boxE, [rigid('crate', 1000, 700, 600)])
    expect(leftOut).toEqual([])
    expect(placed).toHaveLength(1)
    expect(insideVessel(placed[0], boxE)).toBe(true)
  })

  it('rejects an item longer than the box', () => {
    const { leftOut } = placeRigid(boxE, [rigid('beam', 1100, 100, 100)])
    expect(leftOut).toEqual([{ itemId: 'beam', unit: 0, reason: 'too-big' }])
  })

  it('never lays down an item marked keep upright', () => {
    const { leftOut } = placeRigid(boxE, [rigid('tall', 100, 100, 900, 1, { keepUpright: true })])
    expect(leftOut).toEqual([{ itemId: 'tall', unit: 0, reason: 'too-big' }])
  })

  it('lays the same item down when it may', () => {
    const { placed } = placeRigid(boxE, [rigid('tall', 100, 100, 900)])
    expect(placed).toHaveLength(1)
    expect(placed[0].h).toBe(100)
  })
})
