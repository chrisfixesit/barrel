import { packLoad, suggestVessel } from '../packing/load'
import type { LoadResult } from '../packing/load'
import type { LoadDoc, Vessel } from '../packing/types'

export type Suggestion = { vessel: Vessel; holdsAll: boolean } | null
export type Computed = { result: LoadResult; suggestion: Suggestion }

/** Pack the whole load and, if anything is left out, suggest a size for just that. */
export function computeLoad(doc: LoadDoc, catalogue: Vessel[]): Computed {
  const result = packLoad(doc.vessels, doc.rigid, doc.soft)
  if (result.leftOut.length === 0) return { result, suggestion: null }

  const out = new Map<string, number>()
  for (const l of result.leftOut) out.set(l.itemId, (out.get(l.itemId) ?? 0) + 1)
  const left = <T extends { id: string; qty: number }>(items: T[]) =>
    items.filter((item) => out.has(item.id)).map((item) => ({ ...item, qty: out.get(item.id)! }))

  return { result, suggestion: suggestVessel(catalogue, left(doc.rigid), left(doc.soft)) }
}
