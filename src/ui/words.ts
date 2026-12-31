import type { CloseFit } from '../packing/closeFit'
import type { LeftOut, RigidItem, SoftItem, Verdict, Vessel } from '../packing/types'
import type { LoadResult } from '../packing/load'
import type { Suggestion } from '../state/compute'
import { formatLength, formatWeight, fromMm } from '../units'
import type { UnitSystem } from '../units'

const ANSWERS: Record<Verdict, string> = {
  fits: 'Fits, with room to spare',
  tight: 'Fits, but tight',
  over: "Doesn't all fit",
}

/** The answer, or that there is nothing to answer about yet. */
export const answerText = (verdict: Verdict, empty = false) => (empty ? 'Nothing packed yet' : ANSWERS[verdict])

/** One plain line per item that is left out: how many, what, and why. */
export function leftOutLines(rigid: RigidItem[], soft: SoftItem[], leftOut: LeftOut[]): string[] {
  const names = new Map([...rigid, ...soft].map((item) => [item.id, item.name]))
  const groups = new Map<string, { count: number; reason: LeftOut['reason'] }>()
  for (const l of leftOut) {
    const group = groups.get(l.itemId) ?? { count: 0, reason: l.reason }
    group.count++
    groups.set(l.itemId, group)
  }
  return [...groups].map(
    ([id, g]) => `${g.count} × ${names.get(id) ?? 'Item'}: ${g.reason === 'too-big' ? 'too big to go in' : 'no room left'}`,
  )
}

const CLOSE: Record<CloseFit['kind'], string> = {
  'just-fits': 'only just fits across. Barrels differ by about an inch, and the rim can be narrower than the body, so measure the opening of yours.',
  'just-misses': 'is within an inch of going in. Some barrels are wider: measure the opening of yours and change the size if it is.',
}

/** One line per item whose place in a barrel hangs on its last inch of width. */
export function closeFitLines(rigid: RigidItem[], close: CloseFit[]): string[] {
  const names = new Map(rigid.map((item) => [item.id, item.name]))
  return close.map((c) => `${names.get(c.itemId) ?? 'Item'} ${CLOSE[c.kind]}`)
}

/** About 225 lb: close enough to the common 250 lb handling figure to be worth a call. */
const HEAVY_BARREL_GRAMS = 102_000

/** A nudge when a barrel with no limit set is getting heavy. Shippers rarely publish a figure. */
export function heavyText(vessel: Vessel, weight: number, units: UnitSystem, canSetLimit = true): string | null {
  if (vessel.shape !== 'barrel' || vessel.maxWeight !== undefined || weight < HEAVY_BARREL_GRAMS) return null
  const about = units === 'imperial' ? `${Math.round(weight / 453.59237)} lb` : `${Math.round(weight / 1000)} kg`
  const common = units === 'imperial' ? '250 lb' : '115 kg'
  return `About ${about}. Shippers rarely publish a limit for a barrel, but around ${common} is common. ${canSetLimit ? 'Ask yours, and set the limit above if they give one.' : 'Ask yours.'}`
}

/** A barrel or box described by its inside size. */
export function sizeText(v: Vessel, units: UnitSystem): string {
  if (v.shape === 'barrel') return `${formatLength(v.innerDiameter, units)} across, ${formatLength(v.innerHeight, units)} tall`
  const unit = units === 'imperial' ? 'in' : 'cm'
  return `${[v.w, v.d, v.h].map((n) => Math.round(fromMm(n, units))).join(' × ')} ${unit}`
}

export function suggestionText(s: NonNullable<Suggestion>): string {
  return s.holdsAll
    ? `What's left fits in one more: ${s.vessel.name}.`
    : `No single size holds all of what's left. The largest is: ${s.vessel.name}.`
}

/** The whole list in one line: how many things and roughly what they weigh. */
export function totalsText(rigid: RigidItem[], soft: SoftItem[], units: UnitSystem): string {
  const items = [...rigid, ...soft]
  const things = items.reduce((sum, item) => sum + item.qty, 0)
  const weight = items.reduce((sum, item) => sum + item.qty * item.weight, 0)
  const count = `${things} ${things === 1 ? 'thing' : 'things'}`
  return weight > 0 ? `${count}, about ${formatWeight(weight, units)}` : count
}

/** Where a line ended up, and whether any of it stayed behind. */
export type Where = { text: string; out: boolean }

const howMany = (count: number, of: number) => (count < of ? `${count}` : of === 1 ? '' : of === 2 ? 'Both' : `All ${of}`)

/**
 * One short line for the list: how many of this item went in, into which
 * barrel or box when there are several, and how many were left out.
 */
export function whereText(item: Pick<RigidItem | SoftItem, 'id' | 'qty'>, vessels: Vessel[], result: Pick<LoadResult, 'perVessel' | 'leftOut'>): Where {
  const counts = result.perVessel.map((packed) => packed.placed.filter((p) => p.itemId === item.id).length + (packed.softPlaced[item.id] ?? 0))
  const out = result.leftOut.filter((l) => l.itemId === item.id).length
  const holding = counts.map((count, i) => ({ count, i })).filter((c) => c.count > 0)
  const several = vessels.length > 1

  const parts = holding.map(({ count, i }) => {
    const place = several ? `${vessels[i].shape} ${i + 1}` : `the ${vessels[i].shape}`
    // "All 3 in" only reads right when one barrel or box holds every one of them.
    const lead = holding.length === 1 && out === 0 ? howMany(count, item.qty) : `${count}`
    return lead ? `${lead} in ${place}` : `In ${place}`
  })
  if (out > 0) parts.push(holding.length === 0 ? (item.qty === 1 ? 'Left out' : `${howMany(out, item.qty)} left out`) : `${out} left out`)
  return { text: parts.join(', '), out: out > 0 }
}
