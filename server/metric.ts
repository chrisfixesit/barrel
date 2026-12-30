import { toGrams, toMm } from '../src/units.ts'
import type { LengthUnit, WeightUnit } from '../src/units.ts'

const MM_PER_FOOT = 304.8
const MM3_PER_LITRE = 1_000_000

const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)
const unitOf = (value: unknown) => (typeof value === 'string' ? value.trim().toLowerCase() : '')

function length(value: number, unit: string): number | undefined {
  if (unit === 'ft') return Math.round(value * MM_PER_FOOT * 10) / 10
  if (unit === 'mm' || unit === 'cm' || unit === 'in') return toMm(value, unit as LengthUnit)
  return undefined
}

/**
 * The model reads sizes and weights as they are printed, with their unit, and this
 * turns them into millimetres, grams and cubic millimetres. The sums are done here
 * and not by the model, which reads well and multiplies badly.
 * Anything it cannot convert is left off, so the checks that follow report it.
 */
export function toMetric(entry: unknown): unknown {
  if (typeof entry !== 'object' || entry === null) return entry
  const { w, d, h, unit, litres, weight, weightUnit, ...rest } = entry as Record<string, unknown>
  const item: Record<string, unknown> = { ...rest }

  if (isNumber(w) && isNumber(d) && isNumber(h)) {
    const sides = [w, d, h].map((side) => length(side, unitOf(unit)))
    if (sides.every((side) => side !== undefined)) [item.w, item.d, item.h] = sides
  }

  if (isNumber(litres)) item.volume = Math.round(litres * MM3_PER_LITRE)

  const grams = unitOf(weightUnit)
  if (isNumber(weight) && (grams === 'g' || grams === 'kg' || grams === 'lb' || grams === 'oz')) {
    item.weight = toGrams(weight, grams as WeightUnit)
  }

  return item
}
