import { describe, expect, it } from 'vitest'
import { decodeLoad, encodeLoad } from './codec'
import { EXAMPLE } from '../state/example'

describe('load codec', () => {
  it('round-trips a load', () => {
    expect(decodeLoad(encodeLoad(EXAMPLE))).toEqual(EXAMPLE)
  })

  it('carries shipper warnings and refuses ones it does not know', () => {
    const tagged = { ...EXAMPLE, rigid: [{ ...EXAMPLE.rigid[0], check: ['battery'] }] }
    expect(decodeLoad(JSON.stringify(tagged))).toEqual(tagged)
    const bad = { ...EXAMPLE, rigid: [{ ...EXAMPLE.rigid[0], check: ['<b>anything</b>'] }] }
    expect(decodeLoad(JSON.stringify(bad))).toBeNull()
  })

  it('carries the bag mark and refuses one that is not yes or no', () => {
    const bagged = { ...EXAMPLE, soft: [{ ...EXAMPLE.soft[0], bag: true }] }
    expect(decodeLoad(JSON.stringify(bagged))).toEqual(bagged)
    expect(decodeLoad(JSON.stringify({ ...EXAMPLE, soft: [{ ...EXAMPLE.soft[0], bag: 'yes' }] }))).toBeNull()
  })

  it('refuses another version', () => {
    expect(decodeLoad(JSON.stringify({ ...EXAMPLE, v: 2 }))).toBeNull()
  })

  it('refuses text that is not JSON', () => {
    expect(decodeLoad('not json {')).toBeNull()
  })

  it('refuses input over 64 KB', () => {
    const big = { ...EXAMPLE, rigid: Array.from({ length: 2000 }, () => EXAMPLE.rigid[0]) }
    expect(JSON.stringify(big).length).toBeGreaterThan(65536)
    expect(decodeLoad(JSON.stringify(big))).toBeNull()
  })

  it('refuses a load whose sizes are not numbers above zero', () => {
    const bad = { ...EXAMPLE, rigid: [{ ...EXAMPLE.rigid[0], w: -1 }] }
    expect(decodeLoad(JSON.stringify(bad))).toBeNull()
    const worse = { ...EXAMPLE, vessels: [{ ...EXAMPLE.vessels[0], innerDiameter: 'wide' }] }
    expect(decodeLoad(JSON.stringify(worse))).toBeNull()
  })

  it('refuses a load with more than four vessels or no vessel', () => {
    const v = EXAMPLE.vessels[0]
    expect(decodeLoad(JSON.stringify({ ...EXAMPLE, vessels: [v, v, v, v, v] }))).toBeNull()
    expect(decodeLoad(JSON.stringify({ ...EXAMPLE, vessels: [] }))).toBeNull()
  })

  it('keeps that no barrel has been picked yet, and refuses anything else in its place', () => {
    const asking = { ...EXAMPLE, choosing: true as const }
    expect(decodeLoad(encodeLoad(asking))).toEqual(asking)
    expect(decodeLoad(JSON.stringify({ ...EXAMPLE, choosing: 'yes' }))).toBeNull()
  })
})
