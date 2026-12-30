import { describe, expect, it } from 'vitest'
import { packLoad, suggestVessel } from './load'
import { rigid, soft } from './testkit'
import { VESSELS, vesselById } from '../catalogue/vessels'

const barrel = vesselById('barrel-55')
const boxE = vesselById('box-e')

describe('packLoad', () => {
  it('moves leftovers into the next barrel or box', () => {
    const load = packLoad([barrel, boxE], [rigid('wide', 600, 600, 100)], [])
    expect(load.perVessel[0].placed).toEqual([])
    expect(load.perVessel[1].placed).toHaveLength(1)
    expect(load.leftOut).toEqual([])
    expect(load.verdict).toBe('fits')
  })

  it('keeps unit numbers when a line is split across two vessels', () => {
    const load = packLoad([barrel, barrel], [rigid('cube', 200, 200, 200, 30)], [])
    const first = load.perVessel[0].placed.map((p) => p.unit)
    const second = load.perVessel[1].placed.map((p) => p.unit)
    expect(first.length).toBeGreaterThan(0)
    expect(second.length).toBeGreaterThan(0)
    expect(new Set([...first, ...second]).size).toBe(first.length + second.length)
  })

  it('reports what is still left after the last vessel', () => {
    const load = packLoad([barrel], [rigid('beam', 900, 100, 100)], [soft('duvet', 500_000_000)])
    expect(load.leftOut).toEqual([
      { itemId: 'beam', unit: 0, reason: 'too-big' },
      { itemId: 'duvet', unit: 0, reason: 'no-space' },
    ])
    expect(load.verdict).toBe('over')
  })

  it('moves soft leftovers on as well', () => {
    const load = packLoad([barrel, boxE], [], [soft('clothes', 20_000_000, 10)])
    expect(load.perVessel[0].softPlaced).toEqual({ clothes: 7 })
    expect(load.perVessel[1].softPlaced).toEqual({ clothes: 3 })
    expect(load.leftOut).toEqual([])
  })

  it('leaves everything out when there is nothing to pack into', () => {
    const load = packLoad([], [rigid('cube', 200, 200, 200, 2)], [soft('towels', 1_000_000)])
    expect(load.leftOut).toHaveLength(3)
    expect(load.verdict).toBe('over')
  })

  it('is tight when any vessel is tight', () => {
    const load = packLoad([vesselById('box-eo')], [rigid('crate', 760, 420, 420)], [])
    expect(load.verdict).toBe('tight')
  })
})

describe('suggestVessel', () => {
  it('suggests the smallest size that holds what is left', () => {
    const suggestion = suggestVessel(VESSELS, [rigid('trunk', 700, 400, 400)], [])
    expect(suggestion?.vessel.id).toBe('box-eo')
    expect(suggestion?.holdsAll).toBe(true)
  })

  it('suggests the largest size when nothing holds it all', () => {
    const suggestion = suggestVessel(VESSELS, [rigid('crate', 1000, 700, 600, 3)], [])
    expect(suggestion?.vessel.id).toBe('box-e')
    expect(suggestion?.holdsAll).toBe(false)
  })

  it('suggests nothing when nothing is left', () => {
    expect(suggestVessel(VESSELS, [], [])).toBeNull()
  })
})
