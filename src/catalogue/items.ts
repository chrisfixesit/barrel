/**
 * Everyday things with researched sizes (millimetres, grams, cubic
 * millimetres). Rigid sizes and weights are retailer or maker listings named
 * in docs/research; "estimate" marks the ones worked out from a range.
 * Soft goods have no published pack size anywhere, so they use a garment's
 * typical weight at 0.20 kg a litre, the density of a hand-packed suitcase.
 */
export type Preset =
  | { id: string; name: string; kind: 'rigid'; w: number; d: number; h: number; weight: number; keepUpright?: boolean }
  | { id: string; name: string; kind: 'soft'; volume: number; weight: number; bag?: boolean }

export const PRESETS: Preset[] = [
  { id: 'luncheon-case', name: 'Luncheon meat, case of 12 tins', kind: 'rigid', w: 330, d: 245, h: 86, weight: 4808 },
  { id: 'corned-beef', name: 'Corned beef, 12 oz tin', kind: 'rigid', w: 81, d: 64, h: 91, weight: 399 },
  { id: 'evaporated-milk', name: 'Evaporated milk, 12 oz can', kind: 'rigid', w: 75, d: 75, h: 99, weight: 417 },
  // Bags squash but do not pour: they fill gaps a bag could stand in. Volume is the listed 374 x 201 x 91 and 219 x 157 x 127 mm.
  { id: 'rice-10lb', name: 'Rice, 10 lb bag', kind: 'soft', volume: 374 * 201 * 91, weight: 4536, bag: true },
  { id: 'flour-5lb', name: 'Flour, 5 lb bag', kind: 'soft', volume: 219 * 157 * 127, weight: 2322, bag: true },
  // A 4 lb bag of sugar is a stiff paper brick, so it stays a box.
  { id: 'sugar-4lb', name: 'Sugar, 4 lb bag', kind: 'rigid', w: 102, d: 102, h: 190, weight: 1828 },
  { id: 'oil-gallon', name: 'Cooking oil, 1 gallon', kind: 'rigid', w: 147, d: 145, h: 311, weight: 3556, keepUpright: true },
  { id: 'cereal', name: 'Cereal, family size box', kind: 'rigid', w: 195, d: 74, h: 333, weight: 644 },
  { id: 'milk-tin', name: 'Powdered milk, large tin', kind: 'rigid', w: 160, d: 157, h: 204, weight: 1873 },
  { id: 'detergent', name: 'Laundry detergent, 92 fl oz jug', kind: 'rigid', w: 155, d: 206, h: 308, weight: 3304, keepUpright: true },
  { id: 'soap-3', name: 'Bar soap, pack of 3', kind: 'rigid', w: 102, d: 64, h: 112, weight: 318 },
  { id: 'shoes', name: 'Sneakers, boxed', kind: 'rigid', w: 356, d: 240, h: 121, weight: 748 },
  // Largest carton of five 4 to 6 qt models; weight is the middle of their range (estimate).
  { id: 'air-fryer', name: 'Air fryer, 4 to 6 qt, boxed', kind: 'rigid', w: 332, d: 364, h: 411, weight: 6300 },
  { id: 'tv-32', name: '32 inch TV, boxed', kind: 'rigid', w: 800, d: 518, h: 122, weight: 5220 },
  { id: 'tshirts-5', name: 'T-shirts, 5', kind: 'soft', volume: 3_550_000, weight: 710 },
  { id: 'jeans-2', name: 'Jeans, 2 pairs', kind: 'soft', volume: 6_800_000, weight: 1360 },
  { id: 'towels', name: 'Bath towels, set of four', kind: 'soft', volume: 11_300_000, weight: 2256 },
  // No published weight for a sheet set was found (estimate).
  { id: 'sheets', name: 'Bed sheet set', kind: 'soft', volume: 8_000_000, weight: 1600 },
]
