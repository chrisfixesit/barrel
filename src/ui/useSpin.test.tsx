// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useSpin } from './useSpin'

/** Pretend the person has, or has not, asked their device for less motion. */
function lessMotion(asked: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: asked && query === '(prefers-reduced-motion: reduce)' }))
}

describe('useSpin', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('turns from the start where it is wanted', () => {
    lessMotion(false)
    const { result } = renderHook(() => useSpin(true))
    expect(result.current.turning).toBe(true)
  })

  it('never turns where it is not wanted', () => {
    lessMotion(false)
    const { result } = renderHook(() => useSpin(false))
    expect(result.current.turning).toBe(false)
  })

  it('starts still for anyone who asked for less motion, until they press play', () => {
    lessMotion(true)
    const { result } = renderHook(() => useSpin(true))
    expect(result.current.turning).toBe(false)
    act(() => result.current.toggle())
    expect(result.current.turning).toBe(true)
  })

  it('pauses and plays', () => {
    lessMotion(false)
    const { result } = renderHook(() => useSpin(true))
    act(() => result.current.toggle())
    expect(result.current.turning).toBe(false)
    act(() => result.current.toggle())
    expect(result.current.turning).toBe(true)
  })

  it('stops for good once someone turns the view themselves', () => {
    lessMotion(false)
    const { result } = renderHook(() => useSpin(true))
    act(() => result.current.stop())
    expect(result.current.turning).toBe(false)
  })
})
