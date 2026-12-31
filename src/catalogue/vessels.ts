import type { Vessel } from '../packing/types'

/**
 * Inside sizes in millimetres, smallest volume first. Sizes vary a little
 * between sellers, so every one is editable in the app.
 * The barrel is a drum maker's stated inside size (21.5 in across, 34.5 in
 * tall). The often-quoted 22.5 in is the outside of the same drum. The
 * E-container is the 42 x 29 x 25.5 in that a shipper and a box supplier both
 * publish. No shipper publishes an "EO" size, so that one is a working figure.
 * The 30 and 77 gallon barrels are added once their inside sizes are confirmed.
 */
export const VESSELS: Vessel[] = [
  { id: 'box-eo', name: 'EO container', shape: 'box', w: 762, d: 432, h: 432 },
  { id: 'barrel-55', name: 'Barrel, 55 gallon', shape: 'barrel', innerDiameter: 546, innerHeight: 876 },
  { id: 'box-eh', name: 'EH container', shape: 'box', w: 914, d: 559, h: 559 },
  { id: 'box-e', name: 'E-container', shape: 'box', w: 1067, d: 737, h: 648 },
]

export function vesselById(id: string): Vessel {
  const found = VESSELS.find((v) => v.id === id)
  if (!found) throw new Error(`Unknown size: ${id}`)
  return found
}
