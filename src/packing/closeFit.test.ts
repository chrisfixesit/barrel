import { describe, expect, it } from 'vitest'
import { acrossNeeded, closeFits } from './closeFit'
import { packLoad } from './load'
import { rigid } from './testkit'
import { vesselById } from '../catalogue/vessels'
import type { Barrel } from './types'

const barrel = vesselById('barrel-55') as Barrel

describe('acrossNeeded', () => {
  it('stands the longest side up and measures corner to corner across the rest', () => {
    expect(acrossNeeded(rigid('a', 300, 400, 800), barrel)).toBe(500)
  })
  it('never lays down something that must stay upright', () => {
    expect(acrossNeeded(rigid('a', 300, 800, 400, 1, { keepUpright: true }), barrel)).toBeCloseTo(Math.hypot(300, 800))
  })
  it('is infinite when no side fits under the rim', () => {
    expect(acrossNeeded(rigid('a', 900, 900, 900), barrel)).toBe(Infinity)
  })
})

describe('closeFits', () => {
  const check = (...items: ReturnType<typeof rigid>[]) => closeFits([barrel], items, packLoad([barrel], items, []))

  it('says nothing about things with room to spare', () => {
    expect(check(rigid('a', 300, 300, 300))).toEqual([])
    // Flat on its 380 x 380 face it would be close, but it can stand on a narrower one.
    expect(check(rigid('b', 380, 380, 300))).toEqual([])
  })
  it('flags something that goes in with under an inch to spare across', () => {
    // A 380 mm cube needs 537 mm across; the barrel is 546.
    expect(check(rigid('a', 380, 380, 380))).toEqual([{ itemId: 'a', kind: 'just-fits' }])
  })
  it('flags something left out that a barrel an inch wider would take', () => {
    // A 395 mm cube needs 559 mm across.
    expect(check(rigid('a', 395, 395, 395))).toEqual([{ itemId: 'a', kind: 'just-misses' }])
  })
  it('says nothing about something far too big', () => {
    expect(check(rigid('a', 500, 500, 500))).toEqual([])
  })
  it('lists an item once however many there are', () => {
    expect(check(rigid('a', 380, 380, 380, 2))).toEqual([{ itemId: 'a', kind: 'just-fits' }])
  })
  it('leaves boxes alone', () => {
    const box = vesselById('box-eo')
    const items = [rigid('a', 760, 430, 430)]
    expect(closeFits([box], items, packLoad([box], items, []))).toEqual([])
  })
})
