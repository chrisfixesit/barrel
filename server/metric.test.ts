import { describe, expect, it } from 'vitest'
import { toMetric } from './metric'
import { validateItems } from './validate'

describe('toMetric', () => {
  it('converts a size printed in inches and a weight in pounds', () => {
    const tote = toMetric({ name: 'Storage tote', qty: 2, soft: false, w: 30.5, d: 20.4, h: 14.3, unit: 'in', weight: 6.2, weightUnit: 'lb', source: 'order' })
    expect(validateItems([tote]).items).toEqual([
      { name: 'Storage tote', qty: 2, soft: false, w: 775, d: 518, h: 363, weight: 2812, source: 'order' },
    ])
  })

  it.each([
    ['cm', 40, 400],
    ['mm', 400, 400],
    ['ft', 2, 609.6],
    ['IN', 10, 254],
  ])('reads a side in %s', (unit, value, mm) => {
    expect(toMetric({ w: value, d: value, h: value, unit })).toMatchObject({ w: mm, d: mm, h: mm })
  })

  it.each([
    ['kg', 2, 2000],
    ['g', 750, 750],
    ['oz', 16, 454],
    ['lb', 10, 4536],
  ])('reads a weight in %s', (weightUnit, value, grams) => {
    expect(toMetric({ weight: value, weightUnit })).toMatchObject({ weight: grams })
  })

  it('turns litres of soft things into cubic millimetres', () => {
    expect(toMetric({ name: 'Towels', qty: 1, soft: true, litres: 12 })).toMatchObject({ soft: true, volume: 12_000_000 })
  })

  it('leaves off a size or weight whose unit it does not know, so the checks can say so', () => {
    const odd = toMetric({ name: 'Mystery', qty: 1, soft: false, w: 3, d: 2, h: 1, unit: 'cubits', weight: 4, weightUnit: 'stone', source: 'guess' })
    expect(odd).toEqual({ name: 'Mystery', qty: 1, soft: false, source: 'guess' })
    expect(validateItems([odd])).toEqual({ items: [], notes: [`Couldn't read the size of "Mystery".`] })
  })

  it('leaves off numbers that are not numbers', () => {
    expect(toMetric({ w: '30', d: 20, h: 10, unit: 'in', weight: 'heavy', weightUnit: 'lb', litres: null })).toEqual({})
  })

  it('passes through anything that is not an entry', () => {
    expect(toMetric('rice')).toBe('rice')
    expect(toMetric(null)).toBeNull()
  })
})
