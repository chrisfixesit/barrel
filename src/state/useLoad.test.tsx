// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { useLoad } from './useLoad'

describe('useLoad', () => {
  beforeEach(() => window.localStorage.clear())

  it('keeps nothing on the phone until the list is changed', () => {
    const { result } = renderHook(() => useLoad())
    // Only opening the page must not store the example: a stored copy would outlive a better one.
    expect(window.localStorage.length).toBe(0)

    const first = result.current.doc
    act(() => result.current.setDoc({ ...first, units: 'metric' }))
    expect(window.localStorage.length).toBe(1)
    const changed = window.localStorage.getItem(window.localStorage.key(0)!)

    // Going back to the list as first loaded is a change too, and is kept.
    act(() => result.current.setDoc(first))
    expect(window.localStorage.getItem(window.localStorage.key(0)!)).not.toBe(changed)
  })
})
