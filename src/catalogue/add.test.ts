import { describe, expect, it } from 'vitest'
import { withPreset } from './add'
import { PRESETS } from './items'
import { checkTier } from '../checks'

const preset = (id: string) => PRESETS.find((p) => p.id === id)!

describe('withPreset', () => {
  it('adds a rigid preset as one line marked as a guess, so its size reads as changeable', () => {
    const { rigid, soft } = withPreset([], [], preset('rice-10lb'), 'new-1')
    expect(soft).toEqual([])
    expect(rigid).toEqual([{ id: 'new-1', name: 'Rice, 10 lb bag', w: 374, d: 201, h: 91, weight: 4536, qty: 1, source: 'guess' }])
  })

  it('keeps a bottle upright and adds soft things as soft', () => {
    expect(withPreset([], [], preset('oil-gallon'), 'a').rigid[0].keepUpright).toBe(true)
    const { rigid, soft } = withPreset([], [], preset('towels'), 'b')
    expect(rigid).toEqual([])
    expect(soft).toEqual([{ id: 'b', name: 'Bath towels, set of four', volume: 11_300_000, weight: 2256, qty: 1, source: 'guess' }])
  })

  it('counts up the line already there when the same one is picked again', () => {
    const once = withPreset([], [], preset('rice-10lb'), 'a')
    const twice = withPreset(once.rigid, once.soft, preset('rice-10lb'), 'b')
    expect(twice.rigid).toHaveLength(1)
    expect(twice.rigid[0]).toMatchObject({ id: 'a', qty: 2 })
  })

  it('starts a new line when the earlier one has had its size changed', () => {
    const once = withPreset([], [], preset('rice-10lb'), 'a')
    const edited = [{ ...once.rigid[0], w: 400 }]
    expect(withPreset(edited, [], preset('rice-10lb'), 'b').rigid).toHaveLength(2)
  })

  it('stops counting at the most a line may hold', () => {
    const full = [{ ...withPreset([], [], preset('rice-10lb'), 'a').rigid[0], qty: 200 }]
    expect(withPreset(full, [], preset('rice-10lb'), 'b').rigid[0].qty).toBe(200)
  })

  it('offers a television that carries its shipper mark', () => {
    expect(checkTier(withPreset([], [], preset('tv-32'), 'a').rigid[0])).toBe('ask')
  })
})
