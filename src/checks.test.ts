import { describe, expect, it } from 'vitest'
import { checkLines, checkTier, checksFor } from './checks'
import { rigid, soft } from './packing/testkit'

const named = (name: string) => checksFor({ name })

describe('checksFor', () => {
  it('finds nothing to ask about in ordinary goods', () => {
    for (const name of ['Rice, 10 lb bag', 'Sunglasses', 'Raisins', 'Phone case', 'Bath towels', 'Torch', 'TV stand', 'Laptop sleeve'])
      expect(named(name)).toEqual([])
  })
  it('knows the common things by name', () => {
    expect(named('Anker power bank')).toEqual(['loose-battery'])
    expect(named('Portable power station')).toEqual(['big-battery'])
    expect(named('Laptop, 15 inch')).toEqual(['battery'])
    expect(named('Hairspray')).toEqual(['aerosol'])
    expect(named('Perfume 3.4 oz')).toEqual(['flammable'])
    expect(named('Bleach, 121 fl oz')).toEqual(['bleach'])
    expect(named('32 inch TV')).toEqual(['glass'])
    expect(named('Frozen chicken')).toEqual(['perishable'])
    expect(named('Air freshener')).toEqual(['aerosol'])
  })
  it('adds what the reader tagged to what the name says, once each', () => {
    expect(checksFor({ name: 'JBL Flip 7', check: ['battery'] })).toEqual(['battery'])
    expect(checksFor({ name: 'Laptop', check: ['battery', 'glass'] })).toEqual(['battery', 'glass'])
  })
  it('names the stronger battery warning only', () => {
    expect(checksFor({ name: 'Laptop power bank', check: ['battery'] })).toEqual(['loose-battery'])
    expect(checksFor({ name: 'Electric bike', check: ['battery'] })).toEqual(['big-battery'])
  })
})

describe('checkLines', () => {
  it('gives one line per kind of warning, naming the items', () => {
    const lines = checkLines(
      [rigid('a', 1, 1, 1, 1, { name: 'Power bank' }), rigid('b', 1, 1, 1, 1, { name: 'Phone', check: ['battery'] }), rigid('c', 1, 1, 1, 2, { name: 'Kindle', check: ['battery'] })],
      [soft('d', 1, 1, { name: 'T-shirts' })],
    )
    expect(lines).toEqual({
      firm: ['Power bank: a loose lithium battery. Many shippers refuse these or charge extra.'],
      ask: ['Phone, Kindle: a lithium battery inside. Tell your shipper. Most take these, and some charge a fee.'],
    })
  })
  it('says nothing when there is nothing to ask', () => {
    expect(checkLines([rigid('a', 1, 1, 1)], [])).toEqual({ firm: [], ask: [] })
  })
  it('puts what is usually refused apart from what only needs asking about', () => {
    expect(checkTier({ name: 'Hairspray' })).toBe('firm')
    expect(checkTier({ name: 'Frozen fish' })).toBe('firm')
    expect(checkTier({ name: 'Bleach' })).toBe('ask')
    expect(checkTier({ name: 'Laptop, with a spare battery pack' })).toBe('firm')
    expect(checkTier({ name: 'Rice' })).toBeNull()
  })
})
