import { describe, expect, it } from 'vitest'
import { validateItems } from './validate'

const rice = { name: 'Rice, 10 lb bag', qty: 4, soft: false, w: 380, d: 250, h: 90, weight: 4536, source: 'guess' }

describe('validateItems', () => {
  it('passes a good entry through unchanged', () => {
    expect(validateItems([rice])).toEqual({ items: [rice], notes: [] })
  })

  it('caps a quantity at 200 and says so', () => {
    const { items, notes } = validateItems([{ ...rice, qty: 500 }])
    expect(items[0].qty).toBe(200)
    expect(notes).toHaveLength(1)
  })

  it('drops an entry with a size below zero and says so', () => {
    const { items, notes } = validateItems([{ ...rice, w: -5 }])
    expect(items).toEqual([])
    expect(notes).toHaveLength(1)
  })

  it('drops an entry with a side over three metres', () => {
    expect(validateItems([{ ...rice, h: 3001 }]).items).toEqual([])
  })

  it('drops an entry whose quantity is not a number above zero', () => {
    expect(validateItems([{ ...rice, qty: 0 }, { ...rice, qty: 'four' }]).items).toEqual([])
  })

  it('returns nothing and one note for a reply that is not a list', () => {
    expect(validateItems('hello')).toEqual({ items: [], notes: ["Couldn't read that"] })
  })

  it('keeps at most 60 entries', () => {
    const { items, notes } = validateItems(Array.from({ length: 70 }, () => rice))
    expect(items).toHaveLength(60)
    expect(notes).toHaveLength(1)
  })

  it('needs a volume for a soft entry and ignores its sides', () => {
    const clothes = { name: 'Clothes', qty: 1, soft: true, volume: 15_000_000, source: 'guess' }
    expect(validateItems([clothes]).items).toEqual([clothes])
    expect(validateItems([{ ...clothes, volume: 0 }]).items).toEqual([])
  })

  it('never treats an unknown source as a fact', () => {
    expect(validateItems([{ ...rice, source: 'verified' }]).items[0].source).toBe('guess')
    expect(validateItems([{ ...rice, source: 'order' }]).items[0].source).toBe('order')
  })

  it('forgets a weight that is not above zero instead of dropping the entry', () => {
    const { items } = validateItems([{ ...rice, weight: 0 }])
    expect(items).toHaveLength(1)
    expect(items[0].weight).toBeUndefined()
  })

  it('trims a long name to 80 characters and drops an entry with no name', () => {
    const { items } = validateItems([{ ...rice, name: 'x'.repeat(200) }, { ...rice, name: '   ' }])
    expect(items).toHaveLength(1)
    expect(items[0].name).toHaveLength(80)
  })

  it('carries nothing through that it did not check', () => {
    const { items } = validateItems([{ ...rice, address: '12 Private Road', keepUpright: true }])
    expect(items[0]).toEqual(rice)
  })

  it('keeps only the shipper warnings it knows, once each', () => {
    const { items } = validateItems([{ ...rice, check: ['battery', 'made-up', 'battery', 7, 'glass'] }])
    expect(items[0].check).toEqual(['battery', 'glass'])
  })

  it('leaves the warnings off when there are none, or they are not a list', () => {
    expect(validateItems([{ ...rice, check: [] }]).items[0]).toEqual(rice)
    expect(validateItems([{ ...rice, check: 'battery' }]).items[0]).toEqual(rice)
  })

  it('keeps the bag mark on a soft item only', () => {
    const bag = { name: 'Rice, 10 lb bag', qty: 2, soft: true, volume: 6_840_000, source: 'guess', bag: true }
    expect(validateItems([bag]).items[0]).toEqual(bag)
    expect(validateItems([{ ...rice, bag: true }]).items[0]).toEqual(rice)
    expect(validateItems([{ ...bag, bag: 'yes' }]).items[0].bag).toBeUndefined()
  })
  it('asks the person to check a pack that may have been sized as one piece', () => {
    const { items, notes } = validateItems([{ ...rice, name: 'Case of sardines', onePiece: true }])
    expect(items).toEqual([{ ...rice, name: 'Case of sardines' }])
    expect(notes).toEqual(['"Case of sardines" may be sized as one piece, not the whole pack. Check its size.'])
  })
})
