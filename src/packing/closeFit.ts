import type { LoadResult } from './load'
import type { Barrel, RigidItem, Vessel } from './types'

/**
 * Barrels sold as the same size differ by about an inch across, so an item
 * within this much of the wall, either side, is worth a tape measure.
 */
export const CLOSE_MM = 25

export type CloseFit = { itemId: string; kind: 'just-fits' | 'just-misses' }

/**
 * The narrowest barrel, measured across, that takes this item on its own:
 * one side stands under the rim and the other two span corner to corner.
 * Infinity when no side fits under the rim.
 */
export function acrossNeeded(item: RigidItem, barrel: Barrel): number {
  const stands: [number, number, number][] = item.keepUpright
    ? [[item.h, item.w, item.d]]
    : [[item.h, item.w, item.d], [item.w, item.d, item.h], [item.d, item.w, item.h]]
  return Math.min(
    ...stands.map(([up, a, b]) => (up <= barrel.innerHeight ? Math.hypot(a, b) : Infinity)),
  )
}

/**
 * Items whose place in a barrel hangs on its last inch of width: placed with
 * less than that to spare, or left out as too big by less than that.
 * It reads the packed result and never changes it.
 */
export function closeFits(vessels: Vessel[], rigid: RigidItem[], result: LoadResult): CloseFit[] {
  const byId = new Map(rigid.map((item) => [item.id, item]))
  const found = new Map<string, CloseFit['kind']>()

  vessels.forEach((vessel, i) => {
    if (vessel.shape !== 'barrel') return
    for (const p of result.perVessel[i]?.placed ?? []) {
      const item = byId.get(p.itemId)
      if (item && acrossNeeded(item, vessel) > vessel.innerDiameter - CLOSE_MM) found.set(item.id, 'just-fits')
    }
  })

  const barrels = vessels.filter((v): v is Barrel => v.shape === 'barrel')
  for (const l of result.leftOut) {
    const item = byId.get(l.itemId)
    if (!item || l.reason !== 'too-big' || found.has(item.id)) continue
    if (barrels.some((b) => acrossNeeded(item, b) <= b.innerDiameter + CLOSE_MM)) found.set(item.id, 'just-misses')
  }

  return rigid.filter((item) => found.has(item.id)).map((item) => ({ itemId: item.id, kind: found.get(item.id)! }))
}
