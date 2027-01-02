import { knownChecks } from './checks.ts'
import type { Check } from './checks.ts'

/** One item as read from a screenshot or plain words. Millimetres, grams, cubic millimetres. */
export type ReadItem = {
  name: string
  qty: number
  soft: boolean
  w?: number
  d?: number
  h?: number
  volume?: number
  weight?: number
  /** 'order' only when the size was printed in what the user gave us. */
  source: 'order' | 'guess'
  /** What a shipper may ask about. Only tags on the fixed list. */
  check?: Check[]
  /** A soft bag of dry goods, which needs a pocket its own size. */
  bag?: boolean
}

const MAX_ITEMS = 60
const MAX_QTY = 200
const MAX_SIDE = 3000
const MAX_NAME = 80

const positive = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value > 0

/**
 * Check what the model returned before any of it reaches the packer.
 * Only checked fields are carried through; everything else is dropped.
 */
export function validateItems(raw: unknown): { items: ReadItem[]; notes: string[] } {
  if (!Array.isArray(raw)) return { items: [], notes: ["Couldn't read that"] }

  const items: ReadItem[] = []
  const notes: string[] = []

  for (const entry of raw) {
    if (items.length === MAX_ITEMS) {
      notes.push(`Only the first ${MAX_ITEMS} items were added.`)
      break
    }
    if (typeof entry !== 'object' || entry === null) continue
    const e = entry as Record<string, unknown>

    const name = typeof e.name === 'string' ? e.name.trim().slice(0, MAX_NAME) : ''
    if (!name) continue

    if (!positive(e.qty) || Math.floor(e.qty) < 1) {
      notes.push(`Couldn't read how many of "${name}".`)
      continue
    }
    let qty = Math.floor(e.qty)
    if (qty > MAX_QTY) {
      qty = MAX_QTY
      notes.push(`"${name}" was cut to ${MAX_QTY}, the most per line.`)
    }

    const soft = e.soft === true
    const source = e.source === 'order' ? 'order' : 'guess'
    const item: ReadItem = { name, qty, soft, source }

    if (soft) {
      if (!positive(e.volume)) {
        notes.push(`Couldn't read the size of "${name}".`)
        continue
      }
      item.volume = Math.round(e.volume)
      if (e.bag === true) item.bag = true
    } else {
      const sides = [e.w, e.d, e.h]
      if (!sides.every((side) => positive(side) && side <= MAX_SIDE)) {
        notes.push(`Couldn't read the size of "${name}".`)
        continue
      }
      item.w = Math.round(e.w as number)
      item.d = Math.round(e.d as number)
      item.h = Math.round(e.h as number)
    }

    if (positive(e.weight)) item.weight = Math.round(e.weight)
    const check = knownChecks(e.check)
    if (check.length > 0) item.check = check
    if (e.onePiece === true) notes.push(`"${name}" may be sized as one piece, not the whole pack. Check its size.`)
    items.push(item)
  }

  return { items, notes }
}
