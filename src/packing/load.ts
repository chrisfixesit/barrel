import { pack } from './pack'
import { TIGHT_AT, vesselVolume } from './types'
import type { LeftOut, PackResult, RigidItem, SoftItem, Verdict, Vessel } from './types'

export type LoadResult = { perVessel: PackResult[]; leftOut: LeftOut[]; verdict: Verdict }

/** The unit numbers of each item still waiting to be packed. */
type Waiting = Map<string, number[]>

function allUnits(items: { id: string; qty: number }[]): Waiting {
  return new Map(items.map((item) => [item.id, Array.from({ length: item.qty }, (_, unit) => unit)]))
}

function waitingLines<T extends { id: string; qty: number }>(items: T[], waiting: Waiting): T[] {
  return items
    .map((item) => ({ ...item, qty: waiting.get(item.id)?.length ?? 0 }))
    .filter((item) => item.qty > 0)
}

/**
 * Pack several barrels or boxes in order. Whatever one leaves out, for any
 * reason, is offered to the next. Per-vessel results carry no left-out list;
 * what is still out after the last vessel is reported once, at the top.
 */
export function packLoad(vessels: Vessel[], rigid: RigidItem[], soft: SoftItem[]): LoadResult {
  const rigidWaiting = allUnits(rigid)
  const softWaiting = allUnits(soft)
  const perVessel: PackResult[] = []
  let leftOut: LeftOut[] = []

  if (vessels.length === 0) {
    for (const item of [...rigid, ...soft])
      for (let unit = 0; unit < item.qty; unit++) leftOut.push({ itemId: item.id, unit, reason: 'no-space' })
  }

  for (const vessel of vessels) {
    const result = pack(vessel, waitingLines(rigid, rigidWaiting), waitingLines(soft, softWaiting))

    // pack() numbers units from zero; map them back to the original unit numbers.
    const placed = result.placed.map((p) => ({ ...p, unit: rigidWaiting.get(p.itemId)![p.unit] }))
    leftOut = result.leftOut.map((l) => ({
      ...l,
      unit: (rigidWaiting.get(l.itemId) ?? softWaiting.get(l.itemId))![l.unit],
    }))

    const stillOut = new Map<string, number[]>()
    for (const l of leftOut) stillOut.set(l.itemId, [...(stillOut.get(l.itemId) ?? []), l.unit])
    for (const waiting of [rigidWaiting, softWaiting])
      for (const id of waiting.keys()) waiting.set(id, stillOut.get(id) ?? [])

    const overWeight = vessel.maxWeight !== undefined && result.weight > vessel.maxWeight
    perVessel.push({
      ...result,
      placed,
      leftOut: [],
      verdict: overWeight ? 'over' : result.fillRatio >= TIGHT_AT ? 'tight' : 'fits',
    })
  }

  const verdict: Verdict =
    leftOut.length > 0 || perVessel.some((r) => r.verdict === 'over')
      ? 'over'
      : perVessel.some((r) => r.verdict === 'tight')
        ? 'tight'
        : 'fits'
  return { perVessel, leftOut, verdict }
}

/**
 * The smallest size that holds everything given; if none does, the largest,
 * flagged as not holding it all. Null when there is nothing to pack.
 */
export function suggestVessel(
  catalogue: Vessel[],
  rigid: RigidItem[],
  soft: SoftItem[],
): { vessel: Vessel; holdsAll: boolean } | null {
  const units = [...rigid, ...soft].reduce((sum, item) => sum + item.qty, 0)
  if (units === 0 || catalogue.length === 0) return null
  const bySize = [...catalogue].sort((a, b) => vesselVolume(a) - vesselVolume(b))
  for (const vessel of bySize) {
    if (pack(vessel, rigid, soft).verdict !== 'over') return { vessel, holdsAll: true }
  }
  return { vessel: bySize[bySize.length - 1], holdsAll: false }
}
