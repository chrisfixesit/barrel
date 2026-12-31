import { vesselById } from '../catalogue/vessels'
import type { LoadDoc } from '../packing/types'

/**
 * The packed barrel a first-time visitor sees, so the page shows a result
 * straight away. Every item is invented.
 */
export const EXAMPLE: LoadDoc = {
  v: 1,
  units: 'imperial',
  vessels: [vesselById('barrel-55')],
  rigid: [
    { id: 'ex-tins', name: 'Case of tinned food (24)', w: 400, d: 270, h: 120, weight: 9500, qty: 2, source: 'yours' },
    { id: 'ex-rice', name: 'Rice, 10 lb bag', w: 380, d: 250, h: 90, weight: 4536, qty: 3, source: 'guess' },
    { id: 'ex-oil', name: 'Cooking oil, 1 gallon', w: 150, d: 150, h: 300, weight: 3600, qty: 1, keepUpright: true, source: 'guess' },
    { id: 'ex-shoes', name: 'Sneakers, boxed', w: 330, d: 200, h: 120, weight: 1200, qty: 2, source: 'order' },
    { id: 'ex-cereal', name: 'Cereal box', w: 200, d: 70, h: 300, weight: 500, qty: 3, source: 'yours' },
    { id: 'ex-milk', name: 'Powdered milk tin', w: 130, d: 130, h: 160, weight: 1100, qty: 2, source: 'yours' },
  ],
  soft: [
    { id: 'ex-clothes', name: 'Clothes for one child', volume: 15_000_000, weight: 3000, qty: 2, source: 'guess' },
    { id: 'ex-towels', name: 'Towels, set of four', volume: 12_000_000, weight: 2400, qty: 1, source: 'guess' },
  ],
}
