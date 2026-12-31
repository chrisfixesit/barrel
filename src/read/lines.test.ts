import { describe, expect, it } from 'vitest'
import { toLines } from './lines'

describe('toLines', () => {
  it('turns read items into rigid and soft lines that keep their source', () => {
    const { rigid, soft } = toLines([
      { name: 'Sneakers', qty: 2, soft: false, w: 330, d: 200, h: 120, weight: 1200, source: 'order' },
      { name: 'Rice', qty: 4, soft: false, w: 380, d: 250, h: 90, source: 'guess' },
      { name: 'Clothes', qty: 1, soft: true, volume: 15_000_000, source: 'guess' },
    ])
    expect(rigid.map((r) => [r.name, r.qty, r.source, r.weight])).toEqual([
      ['Sneakers', 2, 'order', 1200],
      ['Rice', 4, 'guess', 0],
    ])
    expect(soft.map((s) => [s.name, s.volume, s.source])).toEqual([['Clothes', 15_000_000, 'guess']])
    expect(new Set([...rigid, ...soft].map((l) => l.id)).size).toBe(3)
  })

  it('keeps what a shipper may ask about', () => {
    const { rigid } = toLines([{ name: 'Speaker', qty: 1, soft: false, w: 200, d: 80, h: 80, source: 'guess', check: ['battery'] }])
    expect(rigid[0].check).toEqual(['battery'])
  })

  it('keeps a bag a bag', () => {
    const { soft } = toLines([{ name: 'Rice', qty: 1, soft: true, volume: 6_840_000, source: 'guess', bag: true }])
    expect(soft[0].bag).toBe(true)
  })
})
