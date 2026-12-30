import { describe, expect, it } from 'vitest'
import { pack } from './pack'
import { rigid, soft } from './testkit'
import { vesselById } from '../catalogue/vessels'

const barrel = vesselById('barrel-55')

describe('pack', () => {
  it('lets soft items fill 70% of an empty barrel', () => {
    // 218.7 L barrel: 70% is 153 L, so seven 20 L bundles fit and three do not.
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
    // A 200 mm cube takes 8 L, leaving 210.7 L: 70% is 147.5 L, so seven 20 L bundles.
    const result = pack(barrel, [rigid('cube', 200, 200, 200)], [soft('clothes', 20_000_000, 8)])
    expect(result.softPlaced).toEqual({ clothes: 7 })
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
})
