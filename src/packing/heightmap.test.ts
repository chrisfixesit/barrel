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

  describe('something only the middle of a barrel can take', () => {
    const barrel55 = vesselById('barrel-55')

    it('stands a boxed 32 inch TV in the middle, where the tape measure says it fits', () => {
      // 518 x 122 mm on the floor spans 532 mm corner to corner; the barrel is 546 across.
      const { placed, leftOut } = placeRigid(barrel55, [rigid('tv', 800, 518, 122)])
      expect(leftOut).toEqual([])
      expect(placed).toHaveLength(1)
      const p = placed[0]
      expect(p.h).toBe(800)
      expect(Math.hypot(p.x, p.y)).toBeLessThanOrEqual(273)
      expect(Math.hypot(p.x + p.w, p.y + p.d)).toBeLessThanOrEqual(273)
    })

    it('stacks a second one on the first when there is height for it', () => {
      const { placed, leftOut } = placeRigid(barrel55, [rigid('cube', 381, 381, 381, 3)])
      expect(placed.map((p) => p.z)).toEqual([0, 381])
      expect(leftOut).toEqual([{ itemId: 'cube', unit: 2, reason: 'no-space' }])
    })

    it('still refuses what is wider than the barrel', () => {
      expect(placeRigid(barrel55, [rigid('cube', 395, 395, 395)]).leftOut).toEqual([{ itemId: 'cube', unit: 0, reason: 'too-big' }])
    })

    it('packs smaller things around and on top of it', () => {
      const { placed, leftOut } = placeRigid(barrel55, [rigid('cube', 381, 381, 381), rigid('tin', 80, 80, 100, 6)])
      expect(leftOut).toEqual([])
      expect(placed).toHaveLength(7)
      const cube = placed.find((p) => p.itemId === 'cube')!
      for (const tin of placed.filter((p) => p.itemId === 'tin')) {
        const apart = tin.x >= cube.x + cube.w || tin.x + tin.w <= cube.x || tin.y >= cube.y + cube.d || tin.y + tin.d <= cube.y || tin.z >= cube.z + cube.h
        expect(apart).toBe(true)
      }
    })
  })
})

describe('placeRigid on awkward mixes', () => {
  const barrel55 = vesselById('barrel-55')
  const count = (placed: { itemId: string }[], id: string) => placed.filter((p) => p.itemId === id).length
  const rice = (qty: number) => rigid('rice', 374, 201, 91, qty)
  const oil = (qty: number) => rigid('oil', 147, 145, 311, qty)

  it('finds room for tall boxes that largest-first leaves out', () => {
    // Twelve cereal boxes, eight milk tins and four detergent jugs.
    const items = [rigid('cereal', 195, 74, 333, 12), rigid('milk', 160, 157, 204, 8), rigid('det', 155, 206, 308, 4)]
    const plain = placeRigid(barrel55, items, { tries: 1 })
    const tried = placeRigid(barrel55, items)
    expect(plain.placed).toHaveLength(13)
    expect(tried.placed).toHaveLength(16)
    expect(count(tried.placed, 'cereal')).toBe(12)
  })

  it('never does worse than packing largest first', () => {
    for (const items of [[rice(10), oil(18)], [rice(20)], [oil(30)], [rigid('a', 300, 300, 300, 4), rigid('b', 100, 100, 100, 40)]]) {
      const tried = placeRigid(barrel55, items)
      const plain = placeRigid(barrel55, items, { tries: 1 })
      expect(tried.leftOut.length).toBeLessThanOrEqual(plain.leftOut.length)
    }
  })

  it('keeps everything it places inside the barrel and apart', () => {
    const { placed } = placeRigid(barrel55, [rice(10), oil(18)])
    for (const p of placed) expect(insideVessel(p, barrel55)).toBe(true)
    for (let a = 0; a < placed.length; a++)
      for (let b = a + 1; b < placed.length; b++) expect(boxesOverlap(placed[a], placed[b])).toBe(false)
  })

  it('gives the same answer every time', () => {
    expect(placeRigid(barrel55, [rice(10), oil(18)])).toEqual(placeRigid(barrel55, [rice(10), oil(18)]))
  })
})
