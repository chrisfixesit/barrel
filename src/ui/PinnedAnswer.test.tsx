// @vitest-environment jsdom
import { act, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PinnedAnswer } from './PinnedAnswer'

const room = () => document.documentElement.style.getPropertyValue('--pin-height')

describe('PinnedAnswer', () => {
  let height = 48
  let resized = () => {}

  // jsdom lays nothing out, so the bar's height and the news of it changing come from here.
  beforeEach(() => {
    height = 48
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(() => height)
    vi.stubGlobal('ResizeObserver', class {
      constructor(tell: () => void) { resized = tell }
      observe() {}
      disconnect() {}
    })
  })
  afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals() })

  it('keeps as much room clear above a focused control as it takes up', () => {
    render(<PinnedAnswer words="It all fits" percent={44} verdict="fits" />)
    expect(room()).toBe('48px')
  })

  it('makes more room when larger text makes it taller', () => {
    render(<PinnedAnswer words="It all fits" percent={44} verdict="fits" />)
    height = 226
    act(() => resized())
    expect(room()).toBe('226px')
  })

  it('gives the room back when it goes', () => {
    const { unmount } = render(<PinnedAnswer words="It all fits" percent={44} verdict="fits" />)
    unmount()
    expect(room()).toBe('')
  })
})
