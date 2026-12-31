import { isExample } from './example'
import { vesselById } from '../catalogue/vessels'
import { decodeLoad, encodeLoad } from '../share/codec'
import { MAX_VESSELS } from '../packing/types'
import type { LoadDoc, Vessel } from '../packing/types'

export const STORAGE_KEY = 'barrel.load.v1'

type Storage = { getItem(key: string): string | null; setItem(key: string, value: string): void }

/** What a new list starts as: nothing in it, and a 55 gallon barrel shown until one is chosen. */
export const EMPTY: LoadDoc = { v: 1, units: 'imperial', vessels: [vesselById('barrel-55')], rigid: [], soft: [] }

/** The load saved on this phone, or an empty one. Never throws. */
export function loadSaved(storage: Storage): LoadDoc {
  try {
    const saved = storage.getItem(STORAGE_KEY)
    return (saved && decodeLoad(saved)) || EMPTY
  } catch {
    return EMPTY
  }
}

/** Whether this phone holds any list that can be read, so what to pack into has been settled. Never throws. */
export function hasSaved(storage: Pick<Storage, 'getItem'>): boolean {
  try {
    const saved = storage.getItem(STORAGE_KEY)
    return !!saved && !!decodeLoad(saved)
  } catch {
    return false
  }
}

/** Whether this phone holds a list someone has started, not just the example. Never throws. */
export function hasOwnList(storage: Pick<Storage, 'getItem'>): boolean {
  try {
    const saved = storage.getItem(STORAGE_KEY)
    const doc = saved ? decodeLoad(saved) : null
    return !!doc && doc.rigid.length + doc.soft.length > 0 && !isExample(doc)
  } catch {
    return false
  }
}

/** Save the load on this phone. A failure (private mode, full disk) is ignored. */
export function saveLoad(storage: Storage, doc: LoadDoc): void {
  try {
    storage.setItem(STORAGE_KEY, encodeLoad(doc))
  } catch {
    // Saving is a convenience; the app works without it.
  }
}

/** Add a barrel or box to the end of the load. Does nothing once there are four. */
export function addVessel(doc: LoadDoc, vessel: Vessel): LoadDoc {
  if (doc.vessels.length >= MAX_VESSELS) return doc
  const taken = new Set(doc.vessels.map((v) => v.id))
  let id = vessel.id
  for (let n = 2; taken.has(id); n++) id = `${vessel.id}-${n}`
  return { ...doc, vessels: [...doc.vessels, { ...vessel, id }] }
}
