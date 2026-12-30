import type { Vessel } from '../packing/types'

/**
 * Inside sizes in millimetres, smallest volume first. Sizes vary a little
 * between sellers, so every one is editable in the app.
 * Sources are listed in docs/barrel-design.md. The 30 and 77 gallon barrels
 * are added once their inside sizes are confirmed.
 */
export const VESSELS: Vessel[] = [
  { id: 'box-eo', name: 'EO container', shape: 'box', w: 762, d: 432, h: 432 },
  { id: 'barrel-55', name: 'Barrel, 55 gallon', shape: 'barrel', innerDiameter: 572, innerHeight: 851 },
  { id: 'box-eh', name: 'EH container', shape: 'box', w: 914, d: 559, h: 559 },
  { id: 'box-e', name: 'E-container', shape: 'box', w: 1041, d: 730, h: 648 },
]

export function vesselById(id: string): Vessel {
  const found = VESSELS.find((v) => v.id === id)
  if (!found) throw new Error(`Unknown size: ${id}`)
  return found
}
