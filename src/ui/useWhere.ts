import { useState } from 'react'
import type { LoadDoc } from '../packing/types'
import type { LoadResult } from '../packing/load'
import { whereText } from './words'
import type { Where } from './words'

type Kept = { result: LoadResult; words: Map<string, Where> }

/**
 * Where each line of the list ended up, worked out once for each finished pack.
 * The words stay as they are while a new pack runs, so lines keep their height
 * and the buttons under a thumb do not move.
 */
export function useWhere(doc: LoadDoc, result: LoadResult | null | undefined, busy: boolean): (itemId: string) => Where | undefined {
  const [kept, setKept] = useState<Kept | null>(null)
  if (result && !busy && kept?.result !== result) {
    const words = new Map([...doc.rigid, ...doc.soft].map((item) => [item.id, whereText(item, doc.vessels, result)]))
    setKept({ result, words })
    return (id) => words.get(id)
  }
  return (id) => kept?.words.get(id)
}
