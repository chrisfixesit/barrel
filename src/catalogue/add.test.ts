import { describe, expect, it } from 'vitest'
import { presetQty, withPreset } from './add'
import { PRESETS } from './items'
import { checkTier } from '../checks'

const preset = (id: string) => PRESETS.find((p) => p.id === id)!

describe('withPreset', () => {
  it('adds a rigid preset as one line marked as a guess, so its size reads as changeable', () => {
    const { rigid, soft } = withPreset([], [], preset('luncheon-case'), 'new-1')
    expect(soft).toEqual([])
    expect(rigid).toEqual([{ id: 'new-1', name: 'Luncheon meat, case of 12 tins', w: 330, d: 245, h: 86, weight: 4808, qty: 1, source: 'guess' }])
  })

  it('keeps a bottle upright and adds soft things as soft', () => {
    expect(withPreset([], [], preset('oil-gallon'), 'a').rigid[0].keepUpright).toBe(true)
    const { rigid, soft } = withPreset([], [], preset('towels'), 'b')
    expect(rigid).toEqual([])
    expect(soft).toEqual([{ id: 'b', name: 'Bath towels, set of four', volume: 11_300_000, weight: 2256, qty: 1, source: 'guess' }])
  })

  it('adds a bag of rice as a bag that fills the gaps', () => {
    const { rigid, soft } = withPreset([], [], preset('rice-10lb'), 'a')
    expect(rigid).toEqual([])
    expect(soft).toEqual([{ id: 'a', name: 'Rice, 10 lb bag', volume: 374 * 201 * 91, weight: 4536, qty: 1, source: 'guess', bag: true }])
  })

  it('counts up the line already there when the same one is picked again', () => {
    const once = withPreset([], [], preset('luncheon-case'), 'a')
    const twice = withPreset(once.rigid, once.soft, preset('luncheon-case'), 'b')
    expect(twice.rigid).toHaveLength(1)
    expect(twice.rigid[0]).toMatchObject({ id: 'a', qty: 2 })
  })

  it('starts a new line when the earlier one has had its size changed', () => {
    const once = withPreset([], [], preset('luncheon-case'), 'a')
    const edited = [{ ...once.rigid[0], w: 400 }]
    expect(withPreset(edited, [], preset('luncheon-case'), 'b').rigid).toHaveLength(2)
  })

  it('stops counting at the most a line may hold', () => {
    const full = [{ ...withPreset([], [], preset('rice-10lb'), 'a').soft[0], qty: 200 }]
    expect(withPreset([], full, preset('rice-10lb'), 'b').soft[0].qty).toBe(200)
  })

  it('offers a television that carries its shipper mark', () => {
    expect(checkTier(withPreset([], [], preset('tv-32'), 'a').rigid[0])).toBe('ask')
  })
})

describe('presetQty', () => {
  it('is nothing before a common item is picked', () => {
    expect(presetQty([], [], preset('luncheon-case'))).toBe(0)
  })

  it('counts each pick, for boxes and for things that fill the gaps', () => {
    let list = withPreset([], [], preset('luncheon-case'), 'a')
    list = withPreset(list.rigid, list.soft, preset('luncheon-case'), 'b')
    list = withPreset(list.rigid, list.soft, preset('rice-10lb'), 'c')
    expect(presetQty(list.rigid, list.soft, preset('luncheon-case'))).toBe(2)
    expect(presetQty(list.rigid, list.soft, preset('rice-10lb'))).toBe(1)
  })

  it('leaves out a line whose size someone has changed, since the next pick starts a new one', () => {
    const { rigid } = withPreset([], [], preset('luncheon-case'), 'a')
    expect(presetQty([{ ...rigid[0], h: rigid[0].h + 10 }], [], preset('luncheon-case'))).toBe(0)
  })
})
