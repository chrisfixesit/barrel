import { vesselById } from '../catalogue/vessels'
import type { LoadDoc } from '../packing/types'

/**
 * The packed barrel a first-time visitor sees, so the page shows a result
 * straight away. The sizes are the researched ones in the catalogue, so picking a common item adds to these lines.
 */
export const EXAMPLE: LoadDoc = {
  v: 1,
  units: 'imperial',
  vessels: [vesselById('barrel-55')],
  rigid: [
    { id: 'ex-tins', name: 'Luncheon meat, case of 12 tins', w: 330, d: 245, h: 86, weight: 4808, qty: 2, source: 'yours' },
    { id: 'ex-oil', name: 'Cooking oil, 1 gallon', w: 147, d: 145, h: 311, weight: 3556, qty: 1, keepUpright: true, source: 'guess' },
    { id: 'ex-shoes', name: 'Sneakers, boxed', w: 356, d: 240, h: 121, weight: 748, qty: 2, source: 'order' },
    { id: 'ex-cereal', name: 'Cereal, family size box', w: 195, d: 74, h: 333, weight: 644, qty: 3, source: 'yours' },
    { id: 'ex-milk', name: 'Powdered milk, large tin', w: 160, d: 157, h: 204, weight: 1873, qty: 2, source: 'yours' },
  ],
  soft: [
    { id: 'ex-rice', name: 'Rice, 10 lb bag', volume: 374 * 201 * 91, weight: 4536, qty: 3, source: 'guess', bag: true },
    { id: 'ex-clothes', name: 'Clothes for one child', volume: 15_000_000, weight: 3000, qty: 2, source: 'guess' },
    { id: 'ex-towels', name: 'Bath towels, set of four', volume: 11_300_000, weight: 2256, qty: 1, source: 'guess' },
  ],
}

/** Whether a list is still the example, untouched or only trimmed: every line on it came from there. */
export function isExample(doc: Pick<LoadDoc, 'rigid' | 'soft'>): boolean {
  const lines = [...doc.rigid, ...doc.soft]
  const ids = new Set([...EXAMPLE.rigid, ...EXAMPLE.soft].map((item) => item.id))
  return lines.length > 0 && lines.every((item) => ids.has(item.id))
}
