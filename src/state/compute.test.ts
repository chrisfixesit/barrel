import { describe, expect, it } from 'vitest'
import { computeLoad } from './compute'
import { EXAMPLE } from './example'
import { rigid } from '../packing/testkit'
import { VESSELS, vesselById } from '../catalogue/vessels'
import type { LoadDoc } from '../packing/types'

const doc = (over: Partial<LoadDoc>): LoadDoc => ({ v: 1, units: 'imperial', vessels: [vesselById('barrel-55')], rigid: [], soft: [], ...over })

describe('computeLoad', () => {
  it('packs the example with nothing left out', () => {
    const { result, suggestion } = computeLoad(EXAMPLE, VESSELS)
    expect(result.leftOut).toEqual([])
    expect(result.verdict).not.toBe('over')
    expect(suggestion).toBeNull()
  })

  it('suggests a size for only what is left out', () => {
    const { result, suggestion } = computeLoad(doc({ rigid: [rigid('cube', 200, 200, 200), rigid('wide', 600, 600, 100)] }), VESSELS)
    expect(result.leftOut).toEqual([{ itemId: 'wide', unit: 0, reason: 'too-big' }])
    expect(suggestion?.vessel.id).toBe('box-e')
    expect(suggestion?.holdsAll).toBe(true)
  })
})
