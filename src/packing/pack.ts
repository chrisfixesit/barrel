import { bagRoom, placeRigid } from './heightmap'
import { SOFT_FILL_SHARE, TIGHT_AT, vesselVolume } from './types'
import type { LeftOut, PackResult, RigidItem, SoftItem, Vessel } from './types'

/**
 * Pack one barrel or box: rigid items are placed, soft items fill the gaps,
 * weight is totalled, and the answer is fits, tight or over.
 * Weight never removes an item; it only changes the answer.
 */
export function pack(vessel: Vessel, rigid: RigidItem[], soft: SoftItem[]): PackResult {
  const { placed, leftOut: rigidLeftOut } = placeRigid(vessel, rigid)
  const leftOut: LeftOut[] = [...rigidLeftOut]
  const total = vesselVolume(vessel)

  const rigidVolume = placed.reduce((sum, p) => sum + p.w * p.d * p.h, 0)
  const weightOf = new Map(rigid.map((item) => [item.id, item.weight]))
  let weight = placed.reduce((sum, p) => sum + (weightOf.get(p.itemId) ?? 0), 0)

  // Soft items share a fixed part of whatever space the rigid items left.
  let room = SOFT_FILL_SHARE * (total - rigidVolume)
  // A bag squashes but does not pour, so it also has to find a pocket its own size.
  let pockets = soft.some((item) => item.bag) ? SOFT_FILL_SHARE * bagRoom(vessel, placed) : 0
  let softVolume = 0
  const softPlaced: Record<string, number> = {}
  for (const item of soft) {
    for (let unit = 0; unit < item.qty; unit++) {
      if (item.volume <= room && (!item.bag || item.volume <= pockets)) {
        room -= item.volume
        if (item.bag) pockets -= item.volume
        softVolume += item.volume
        weight += item.weight
        softPlaced[item.id] = (softPlaced[item.id] ?? 0) + 1
      } else {
        leftOut.push({ itemId: item.id, unit, reason: 'no-space' })
      }
    }
  }

  const fillRatio = (rigidVolume + softVolume) / total
  const overWeight = vessel.maxWeight !== undefined && weight > vessel.maxWeight
  const verdict = leftOut.length > 0 || overWeight ? 'over' : fillRatio >= TIGHT_AT ? 'tight' : 'fits'
  return { placed, softPlaced, leftOut, fillRatio, weight, verdict }
}
