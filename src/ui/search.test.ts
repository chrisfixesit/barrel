import { describe, expect, it } from 'vitest'
import { matches } from './search'

describe('matches', () => {
  it('finds a name whatever the capitals', () => {
    expect(matches('Corned beef, 12 oz tin', 'BEEF')).toBe(true)
  })

  it('finds part of a word', () => {
    expect(matches('Toothpaste', 'tooth')).toBe(true)
  })

  it('wants every word typed, in any order', () => {
    expect(matches('Rice, 10 lb bag', 'bag rice')).toBe(true)
    expect(matches('Rice, 10 lb bag', 'rice tin')).toBe(false)
  })

  it('reads an accented letter as the plain one', () => {
    expect(matches('Nescafé', 'nescafe')).toBe(true)
  })

  it('matches everything while nothing is typed', () => {
    expect(matches('Beans', '')).toBe(true)
    expect(matches('Beans', '   ')).toBe(true)
  })
})
