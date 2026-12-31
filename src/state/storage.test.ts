import { describe, expect, it } from 'vitest'
import { EMPTY, STORAGE_KEY, addVessel, hasOwnList, hasSaved, loadSaved, saveLoad } from './storage'
import { EXAMPLE } from './example'
import { encodeLoad } from '../share/codec'
import { vesselById } from '../catalogue/vessels'
import type { LoadDoc } from '../packing/types'

function fakeStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial))
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  }
}

const mine: LoadDoc = { ...EXAMPLE, units: 'metric', rigid: [] }

describe('knowing whether someone has started a list', () => {
  const holds = (doc: LoadDoc) => hasOwnList(fakeStorage({ [STORAGE_KEY]: encodeLoad(doc) }))

  it('says no for a first visit, unreadable text, an empty list and the example', () => {
    expect(hasOwnList(fakeStorage())).toBe(false)
    expect(hasOwnList(fakeStorage({ [STORAGE_KEY]: '{{{' }))).toBe(false)
    expect(holds({ ...EXAMPLE, rigid: [], soft: [] })).toBe(false)
    expect(holds(EXAMPLE)).toBe(false)
  })

  it('says yes once something of theirs is on it', () => {
    expect(holds({ ...EXAMPLE, rigid: [...EXAMPLE.rigid, { ...EXAMPLE.rigid[0], id: 'mine' }] })).toBe(true)
  })
})

describe('saving on the phone', () => {
  it('opens on the packed example on a first visit', () => {
    expect(loadSaved(fakeStorage())).toEqual(EMPTY)
    expect(EMPTY.rigid.length + EMPTY.soft.length).toBe(0)
    expect(EMPTY.vessels).toHaveLength(1)
  })

  it('restores a saved load', () => {
    expect(loadSaved(fakeStorage({ [STORAGE_KEY]: encodeLoad(mine) }))).toEqual(mine)
  })

  it('falls back to the example when the saved text is unreadable', () => {
    expect(loadSaved(fakeStorage({ [STORAGE_KEY]: '{{{' }))).toEqual(EMPTY)
  })

  it('falls back to the example when storage itself throws', () => {
    const broken = { getItem: () => { throw new Error('blocked') }, setItem: () => { throw new Error('blocked') } }
    expect(loadSaved(broken)).toEqual(EMPTY)
    expect(() => saveLoad(broken, mine)).not.toThrow()
  })

  it('saves so the next visit gets the same load', () => {
    const storage = fakeStorage()
    saveLoad(storage, mine)
    expect(loadSaved(storage)).toEqual(mine)
  })
})

describe('addVessel', () => {
  it('adds a barrel or box to the end of the load with its own id', () => {
    const next = addVessel(EXAMPLE, vesselById('box-eh'))
    expect(next.vessels).toHaveLength(EXAMPLE.vessels.length + 1)
    expect(new Set(next.vessels.map((v) => v.id)).size).toBe(next.vessels.length)
    expect(next.vessels.at(-1)?.name).toBe('EH container')
  })

  it('does nothing once there are four', () => {
    const v = vesselById('barrel-55')
    const full: LoadDoc = { ...EXAMPLE, vessels: [1, 2, 3, 4].map((n) => ({ ...v, id: `b${n}` })) }
    expect(addVessel(full, vesselById('box-eh'))).toBe(full)
  })
})

describe('hasSaved', () => {
  it('is true only when this phone holds a list that can be read', () => {
    expect(hasSaved(fakeStorage())).toBe(false)
    expect(hasSaved(fakeStorage({ [STORAGE_KEY]: '{{{' }))).toBe(false)
    expect(hasSaved(fakeStorage({ [STORAGE_KEY]: encodeLoad(mine) }))).toBe(true)
  })
})
