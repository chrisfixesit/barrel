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

  it('builds a pack from one piece and how the pieces sit, with room for the carton', () => {
    const cans = toMetric({ name: '12-pack of soda', qty: 1, soft: false, w: 66, d: 66, h: 122, unit: 'mm', pack: [6, 2, 1], source: 'guess' })
    expect(cans).toEqual({ name: '12-pack of soda', qty: 1, soft: false, w: 406, d: 142, h: 132, source: 'guess' })
  })

  it('converts the piece before multiplying', () => {
    expect(toMetric({ w: 2, d: 2, h: 5, unit: 'in', pack: [4, 3, 2] })).toMatchObject({ w: 213.2, d: 162.4, h: 264 })
  })

  it.each([[[6, 2]], [[6, 2, 0]], [[6, 2, 1.5]], [[6, 2, 500]], ['6x2x1'], [[40, 40, 40]]])('ignores a pack it cannot trust: %j', (pack) => {
    // One piece's size would pass for the whole pack, so the size is left off and the checks report it.
    expect(toMetric({ name: 'Case', w: 66, d: 66, h: 122, unit: 'mm', pack })).toEqual({ name: 'Case' })
  })

  it('trusts the count of pieces over a layout that does not add up to it', () => {
    // 24 cans said to sit 6 x 2 x 1 is only 12, so the layout is worked out here: the most compact box.
    const cans = toMetric({ w: 66, d: 66, h: 122, unit: 'mm', pieces: 24, pack: [6, 2, 1] }) as { w: number; d: number; h: number }
    expect((cans.w - 10) * (cans.d - 10) * (cans.h - 10)).toBe(24 * 66 * 66 * 122)
    expect(Math.max(cans.w, cans.d, cans.h)).toBe(274)
  })

  it('works out a layout when only the count of pieces is given', () => {
    expect(toMetric({ w: 216, d: 279, h: 51, unit: 'mm', pieces: 10 })).toEqual({ w: 442, d: 289, h: 265 })
  })

  it('keeps a layout that adds up to the count of pieces', () => {
    expect(toMetric({ w: 66, d: 66, h: 122, unit: 'mm', pieces: 24, pack: [6, 4, 1] })).toEqual({ w: 406, d: 274, h: 132 })
  })

  it('treats one piece as a single thing', () => {
    expect(toMetric({ w: 66, d: 66, h: 122, unit: 'mm', pieces: 1 })).toEqual({ w: 66, d: 66, h: 122 })
  })

  it.each([0, 2.5, 5000, '24'])('leaves the size off when the count of pieces is %j', (pieces) => {
    expect(toMetric({ name: 'Case', w: 66, d: 66, h: 122, unit: 'mm', pieces })).toEqual({ name: 'Case' })
  })

  it("multiplies one piece's weight by the count of pieces", () => {
    expect(toMetric({ w: 66, d: 66, h: 122, unit: 'mm', pieces: 12, pack: [6, 2, 1], weight: 375, weightUnit: 'g' })).toMatchObject({ weight: 4500 })
  })

  it('leaves the weight off when the count of pieces cannot be trusted', () => {
    expect(toMetric({ name: 'Case', w: 66, d: 66, h: 122, unit: 'mm', pieces: 5000, weight: 375, weightUnit: 'g' })).toEqual({ name: 'Case' })
  })

  it('grows a guessed bottle that could not hold what it says it holds', () => {
    // 114 x 76 x 254 mm is 2.2 litres of space, and 158 fl oz is 4.7 litres.
    const jug = toMetric({ w: 114, d: 76, h: 254, unit: 'mm', contents: 158, contentsUnit: 'fl oz', source: 'guess' }) as { w: number; d: number; h: number }
    const litres = (jug.w * jug.d * jug.h) / 1e6
    expect(litres).toBeGreaterThan(4.67 * 1.5 * 0.99)
    expect(litres).toBeLessThan(4.67 * 1.5 * 1.01)
    expect(jug.h / jug.w).toBeCloseTo(254 / 114, 1)
  })

  it.each([
    ['gal', 1, 3.785],
    ['qt', 1, 0.946],
    ['l', 2, 2],
    ['ml', 750, 0.75],
  ])('knows a %s', (contentsUnit, contents, litres) => {
    const item = toMetric({ w: 10, d: 10, h: 10, unit: 'mm', contents, contentsUnit, source: 'guess' }) as { w: number; d: number; h: number }
    expect((item.w * item.d * item.h) / 1e6).toBeCloseTo(litres * 1.5, 1)
  })

  it('leaves a bottle alone when it is already big enough', () => {
    expect(toMetric({ w: 170, d: 170, h: 300, unit: 'mm', contents: 1, contentsUnit: 'gal', source: 'guess' })).toEqual({ w: 170, d: 170, h: 300, source: 'guess' })
  })

  it('checks each piece of a pack against what one piece holds', () => {
    const pack = toMetric({ w: 50, d: 50, h: 100, unit: 'mm', contents: 1, contentsUnit: 'l', pieces: 6, pack: [3, 2, 1], source: 'guess' }) as { w: number; d: number; h: number }
    expect(((pack.w - 10) * (pack.d - 10) * (pack.h - 10)) / 1e6).toBeCloseTo(6 * 1.5, 1)
  })

  it('adds the retail box around a guessed appliance', () => {
    expect(toMetric({ w: 400, d: 300, h: 200, unit: 'mm', boxed: true, source: 'guess' })).toEqual({ w: 445, d: 340, h: 235, source: 'guess' })
  })

  it('never changes a size that was printed', () => {
    expect(toMetric({ w: 114, d: 76, h: 254, unit: 'mm', contents: 158, contentsUnit: 'fl oz', boxed: true, source: 'order' })).toEqual({ w: 114, d: 76, h: 254, source: 'order' })
  })

  it('ignores contents it cannot read', () => {
    expect(toMetric({ w: 100, d: 100, h: 100, unit: 'mm', contents: 5, contentsUnit: 'lb', source: 'guess' })).toEqual({ w: 100, d: 100, h: 100, source: 'guess' })
    expect(toMetric({ w: 100, d: 100, h: 100, unit: 'mm', contents: 'lots', contentsUnit: 'l', source: 'guess' })).toEqual({ w: 100, d: 100, h: 100, source: 'guess' })
  })

  it('reads contents given as a number in quotes', () => {
    const jug = toMetric({ w: 10, d: 10, h: 10, unit: 'mm', contents: '158', contentsUnit: 'fl oz', source: 'guess' }) as { w: number; d: number; h: number }
    expect((jug.w * jug.d * jug.h) / 1e6).toBeCloseTo(4.67 * 1.5, 1)
  })

  it('takes a soft size as given, whatever else comes with it', () => {
    expect(toMetric({ name: 'T-shirts, 5 pack', soft: true, litres: 5, pieces: 5, weight: 500, weightUnit: 'g' })).toEqual({ name: 'T-shirts, 5 pack', soft: true, volume: 5_000_000, weight: 500 })
  })

  it('works out the space a bag takes from its three sides', () => {
    const bag = toMetric({ name: 'Rice, 10 lb bag', qty: 1, soft: true, bag: true, w: 15, d: 8, h: 3.5, unit: 'in', weight: 10, weightUnit: 'lb', source: 'guess' }) as Record<string, number>
    expect(bag.volume).toBe(Math.round(381 * 203.2 * 88.9))
    expect(bag.weight).toBe(4536)
  })
})
