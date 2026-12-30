/**
 * Everyday presets with typical sizes (millimetres, grams, cubic
 * millimetres). All invented and all editable once added.
 */
export type Preset =
  | { id: string; name: string; kind: 'rigid'; w: number; d: number; h: number; weight: number; keepUpright?: boolean }
  | { id: string; name: string; kind: 'soft'; volume: number; weight: number }

export const PRESETS: Preset[] = [
  { id: 'tins-case', name: 'Case of tinned food (24)', kind: 'rigid', w: 400, d: 270, h: 120, weight: 9500 },
  { id: 'rice-10lb', name: 'Rice, 10 lb bag', kind: 'rigid', w: 380, d: 250, h: 90, weight: 4536 },
  { id: 'oil-gallon', name: 'Cooking oil, 1 gallon', kind: 'rigid', w: 150, d: 150, h: 300, weight: 3600, keepUpright: true },
  { id: 'cereal', name: 'Cereal box', kind: 'rigid', w: 200, d: 70, h: 300, weight: 500 },
  { id: 'shoes', name: 'Shoe box', kind: 'rigid', w: 330, d: 200, h: 120, weight: 1200 },
  { id: 'toiletries', name: 'Toiletries bundle', kind: 'rigid', w: 250, d: 200, h: 150, weight: 2000 },
  { id: 'detergent', name: 'Laundry detergent, large', kind: 'rigid', w: 280, d: 140, h: 320, weight: 4700, keepUpright: true },
  { id: 'milk-tin', name: 'Powdered milk tin', kind: 'rigid', w: 130, d: 130, h: 160, weight: 1100 },
  { id: 'appliance', name: 'Small appliance in its box', kind: 'rigid', w: 250, d: 250, h: 400, weight: 3500 },
  { id: 'clothes-child', name: 'Clothes for one child', kind: 'soft', volume: 15_000_000, weight: 3000 },
  { id: 'towels', name: 'Towels, set of four', kind: 'soft', volume: 12_000_000, weight: 2400 },
  { id: 'sheets', name: 'Bed sheet set', kind: 'soft', volume: 6_000_000, weight: 1500 },
]
