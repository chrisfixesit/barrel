export type UnitSystem = 'metric' | 'imperial'
export type LengthUnit = 'mm' | 'cm' | 'in'
export type WeightUnit = 'g' | 'kg' | 'lb' | 'oz'

const MM_PER: Record<LengthUnit, number> = { mm: 1, cm: 10, in: 25.4 }
const GRAMS_PER: Record<WeightUnit, number> = { g: 1, kg: 1000, lb: 453.59237, oz: 28.349523125 }
const MM3_PER_LITRE = 1_000_000
const MM3_PER_CUBIC_FOOT = 28_316_846.592

const oneDecimal = (n: number) => String(Math.round(n * 10) / 10)

/** To millimetres, rounded to a tenth so 22.5 in is exactly 571.5. */
export function toMm(value: number, unit: LengthUnit): number {
  return Math.round(value * MM_PER[unit] * 10) / 10
}

/** To whole grams. */
export function toGrams(value: number, unit: WeightUnit): number {
  return Math.round(value * GRAMS_PER[unit])
}

/** Millimetres as a number in the system's everyday unit (in or cm). */
export function fromMm(mm: number, system: UnitSystem): number {
  const value = system === 'imperial' ? mm / MM_PER.in : mm / MM_PER.cm
  return Math.round(value * 10) / 10
}

export function formatLength(mm: number, system: UnitSystem): string {
  return `${oneDecimal(fromMm(mm, system))} ${system === 'imperial' ? 'in' : 'cm'}`
}

export function formatWeight(grams: number, system: UnitSystem): string {
  return system === 'imperial'
    ? `${oneDecimal(grams / GRAMS_PER.lb)} lb`
    : `${oneDecimal(grams / GRAMS_PER.kg)} kg`
}

export function formatVolume(mm3: number, system: UnitSystem): string {
  return system === 'imperial'
    ? `${oneDecimal(mm3 / MM3_PER_CUBIC_FOOT)} cu ft`
    : `${Math.round(mm3 / MM3_PER_LITRE)} L`
}
