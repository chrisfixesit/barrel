import { MAX_QTY } from '../packing/types'
import type { RigidItem, SoftItem } from '../packing/types'
import type { Preset } from './items'

type SoftPreset = Extract<Preset, { kind: 'soft' }>
type RigidPreset = Exclude<Preset, { kind: 'soft' }>
// A line still counts as the common item while it keeps that item's name and size.
const sameSoft = (preset: SoftPreset) => (line: SoftItem) => line.name === preset.name && line.volume === preset.volume
const sameRigid = (preset: RigidPreset) => (line: RigidItem) => line.name === preset.name && line.w === preset.w && line.d === preset.d && line.h === preset.h

/** How many of a common item are on the list, on the line the next pick would count up. */
export function presetQty(rigid: RigidItem[], soft: SoftItem[], preset: Preset): number {
  const line = preset.kind === 'soft' ? soft.find(sameSoft(preset)) : rigid.find(sameRigid(preset))
  return line?.qty ?? 0
}

/**
 * The list with one more of a common item on it. Picking the same one again
 * counts up its line, as long as that line still has the preset's own size;
 * a line someone has changed is theirs, and the pick starts a new one.
 * Sizes are typical, so the line is marked as a guess.
 */
export function withPreset(rigid: RigidItem[], soft: SoftItem[], preset: Preset, id: string): { rigid: RigidItem[]; soft: SoftItem[] } {
  const more = <T extends { qty: number }>(line: T): T => ({ ...line, qty: Math.min(MAX_QTY, line.qty + 1) })
  const base = { id, name: preset.name, weight: preset.weight, qty: 1, source: 'guess' as const }

  if (preset.kind === 'soft') {
    const at = soft.findIndex(sameSoft(preset))
    if (at >= 0) return { rigid, soft: soft.map((line, i) => (i === at ? more(line) : line)) }
    return { rigid, soft: [...soft, { ...base, volume: preset.volume, ...(preset.bag ? { bag: true } : {}) }] }
  }

  const at = rigid.findIndex(sameRigid(preset))
  if (at >= 0) return { rigid: rigid.map((line, i) => (i === at ? more(line) : line)), soft }
  const { w, d, h } = preset
  return { rigid: [...rigid, { ...base, w, d, h, ...(preset.keepUpright ? { keepUpright: true } : {}) }], soft }
}
