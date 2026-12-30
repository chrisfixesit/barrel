import type { RigidItem, SoftItem } from './types'

/** Test helper: a rigid line with sensible defaults. */
export function rigid(id: string, w: number, d: number, h: number, qty = 1, extra: Partial<RigidItem> = {}): RigidItem {
  return { id, name: id, w, d, h, weight: 1000, qty, source: 'yours', ...extra }
}

/** Test helper: a soft line with sensible defaults. */
export function soft(id: string, volume: number, qty = 1, extra: Partial<SoftItem> = {}): SoftItem {
  return { id, name: id, volume, weight: 500, qty, source: 'yours', ...extra }
}
