import type { ReadItem } from '../../server/validate'
import type { RigidItem, SoftItem } from '../packing/types'

export function newId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

/** Turn what the reader returned into lines for the load, keeping each size's source. */
export function toLines(items: ReadItem[]): { rigid: RigidItem[]; soft: SoftItem[] } {
  const rigid: RigidItem[] = []
  const soft: SoftItem[] = []
  for (const item of items) {
    const base = { id: newId(), name: item.name, qty: item.qty, weight: item.weight ?? 0, source: item.source, ...(item.check ? { check: item.check } : {}) }
    if (item.soft && item.volume) soft.push({ ...base, volume: item.volume, ...(item.bag ? { bag: true } : {}) })
    else if (item.w && item.d && item.h) rigid.push({ ...base, w: item.w, d: item.d, h: item.h })
  }
  return { rigid, soft }
}
