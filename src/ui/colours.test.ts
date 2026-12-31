import { describe, expect, it } from 'vitest'
import { colourFor, inkFor, letterFor } from './colours'

describe('item colours', () => {
  it('gives each line a colour and wraps round after the last', () => {
    expect(colourFor(0)).toBe('#C8102E')
    expect(colourFor(8)).toBe(colourFor(0))
  })

  it('falls back to the first colour for a line it cannot find', () => {
    expect(colourFor(-1)).toBe(colourFor(0))
  })

  it('picks white lettering on dark colours and dark lettering on light ones', () => {
    expect(inkFor(0)).toBe('#FFFFFF')
    expect(inkFor(1)).toBe('#2B1A12')
  })

  it('gives each line its own letter, and keeps going past Z', () => {
    expect(letterFor(0)).toBe('A')
    expect(letterFor(25)).toBe('Z')
    expect(letterFor(26)).toBe('AA')
    expect(letterFor(27)).toBe('AB')
  })

  it('gives no letter to a line it cannot find', () => {
    expect(letterFor(-1)).toBe('')
  })
})
