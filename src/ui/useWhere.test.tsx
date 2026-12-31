// @vitest-environment jsdom
import { renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { vesselById } from '../catalogue/vessels'
import { computeLoad } from '../state/compute'
import { VESSELS } from '../catalogue/vessels'
import type { LoadDoc, RigidItem } from '../packing/types'
import { useWhere } from './useWhere'

const tin: RigidItem = { id: 'tin', name: 'Tin', qty: 2, w: 100, d: 100, h: 100, weight: 400, source: 'guess' }
const docWith = (qty: number): LoadDoc => ({ v: 1, units: 'imperial', vessels: [vesselById('barrel-55')], rigid: [{ ...tin, qty }], soft: [] })

describe('useWhere', () => {
  it('says where a line is once the pack is done', () => {
    const doc = docWith(2)
    const packed = computeLoad(doc, VESSELS).result
    const { result } = renderHook(() => useWhere(doc, packed, false))
    expect(result.current('tin')).toEqual({ text: 'Both in the barrel', out: false })
  })

  it('keeps the last words while a new pack runs, so the list does not jump', () => {
    const two = docWith(2)
    const packedTwo = computeLoad(two, VESSELS).result
    const three = docWith(3)
    const { result, rerender } = renderHook(({ doc, packed, busy }) => useWhere(doc, packed, busy), { initialProps: { doc: two, packed: packedTwo, busy: false } })
    // The count has changed and the old pack is still the newest one.
    rerender({ doc: three, packed: packedTwo, busy: false })
    expect(result.current('tin')).toEqual({ text: 'Both in the barrel', out: false })
    rerender({ doc: three, packed: packedTwo, busy: true })
    expect(result.current('tin')).toEqual({ text: 'Both in the barrel', out: false })
    rerender({ doc: three, packed: computeLoad(three, VESSELS).result, busy: false })
    expect(result.current('tin')).toEqual({ text: 'All 3 in the barrel', out: false })
  })

  it('says nothing before the first pack', () => {
    const { result } = renderHook(() => useWhere(docWith(2), null, true))
    expect(result.current('tin')).toBeUndefined()
  })
})
