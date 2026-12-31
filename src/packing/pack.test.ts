import { describe, expect, it } from 'vitest'
import { pack } from './pack'
import { rigid, soft } from './testkit'
import { vesselById } from '../catalogue/vessels'

const barrel = vesselById('barrel-55')

describe('pack', () => {
  it('lets soft items fill 70% of an empty barrel', () => {
    // 205.1 L barrel: 70% is 143.6 L, so seven 20 L bundles fit and three do not.
    const result = pack(barrel, [], [soft('clothes', 20_000_000, 10)])
    expect(result.softPlaced).toEqual({ clothes: 7 })
    expect(result.leftOut).toEqual([
      { itemId: 'clothes', unit: 7, reason: 'no-space' },
      { itemId: 'clothes', unit: 8, reason: 'no-space' },
      { itemId: 'clothes', unit: 9, reason: 'no-space' },
    ])
    expect(result.verdict).toBe('over')
  })

  it('gives soft items only the space rigid items leave', () => {
    // A 200 mm cube takes 8 L, leaving 197.1 L: 70% is 138 L, so six 20 L bundles.
    const result = pack(barrel, [rigid('cube', 200, 200, 200)], [soft('clothes', 20_000_000, 8)])
    expect(result.softPlaced).toEqual({ clothes: 6 })
  })

  it('calls a load over when it passes a set weight limit, without removing anything', () => {
    const result = pack({ ...barrel, maxWeight: 100_000 }, [rigid('anvil', 100, 100, 100, 1, { weight: 120_000 })], [])
    expect(result.placed).toHaveLength(1)
    expect(result.leftOut).toEqual([])
    expect(result.weight).toBe(120_000)
    expect(result.verdict).toBe('over')
  })

  it('only reports weight when no limit is set', () => {
    const result = pack(barrel, [rigid('anvil', 100, 100, 100, 1, { weight: 120_000 })], [])
    expect(result.weight).toBe(120_000)
    expect(result.verdict).toBe('fits')
  })

  it('says a light load fits', () => {
    const result = pack(barrel, [rigid('cube', 200, 200, 200)], [])
    expect(result.fillRatio).toBeLessThan(0.1)
    expect(result.fillRatio).toBeGreaterThan(0.03)
    expect(result.verdict).toBe('fits')
  })

  it('counts weight only for what was placed', () => {
    const result = pack(barrel, [rigid('wide', 600, 600, 100, 1, { weight: 9000 })], [soft('towels', 1_000_000, 2, { weight: 400 })])
    expect(result.placed).toEqual([])
    expect(result.weight).toBe(800)
  })

  it('says tight when nearly full', () => {
    // One 760 x 420 x 420 crate in an EO container: 134 L of 142 L.
    const result = pack(vesselById('box-eo'), [rigid('crate', 760, 420, 420)], [])
    expect(result.leftOut).toEqual([])
    expect(result.fillRatio).toBeGreaterThanOrEqual(0.9)
    expect(result.verdict).toBe('tight')
  })

  describe('bags of dry goods', () => {
    const RICE = 374 * 201 * 91
    const rice = (qty: number) => soft('rice', RICE, qty, { bag: true })
    const oil = (qty: number) => rigid('oil', 147, 145, 311, qty)

    it('stands bags in the slots between jugs, and no more than those slots hold', () => {
      const result = pack(barrel, [oil(18)], [rice(10)])
      expect(result.placed).toHaveLength(12)
      expect(result.softPlaced).toEqual({ rice: 4 })
      // Six jugs leave room for all ten.
      expect(pack(barrel, [oil(6)], [rice(10)]).leftOut).toEqual([])
    })

    it('does not count slivers beside a big box as room for a bag', () => {
      // A 380 mm square column to the lid leaves only crescents against the wall.
      const column = rigid('column', 380, 380, 860)
      expect(pack(barrel, [column], [rice(4)]).softPlaced).toEqual({})
      // Clothes of the same size do go into those crescents.
      expect(pack(barrel, [column], [soft('clothes', RICE, 4)]).softPlaced).toEqual({ clothes: 4 })
    })

    it('counts the open space above what is packed', () => {
      // The same column at half height leaves the top half of the barrel clear.
      const result = pack(barrel, [rigid('column', 380, 380, 430)], [rice(12)])
      expect(result.softPlaced.rice).toBeGreaterThanOrEqual(8)
      expect(result.softPlaced.rice).toBeLessThan(12)
    })

    it('fills an empty barrel no fuller with bags than with clothes', () => {
      const bags = pack(barrel, [], [rice(40)]).softPlaced.rice
      const clothes = pack(barrel, [], [soft('clothes', RICE, 40)]).softPlaced.clothes
      expect(bags).toBeGreaterThanOrEqual(17)
      expect(bags).toBeLessThanOrEqual(clothes)
    })

    it('shares the room with other soft things', () => {
      const result = pack(barrel, [], [soft('clothes', 100_000_000, 1), rice(20)])
      expect(result.softPlaced.clothes).toBe(1)
      // 70% of 205 L is 143.6 L; clothes take 100 L, leaving room for six 6.84 L bags.
      expect(result.softPlaced.rice).toBe(6)
    })
  })
})
