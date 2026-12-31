import { describe, expect, it } from 'vitest'
import { vesselVolume } from './types'
import { VESSELS, vesselById } from '../catalogue/vessels'

describe('vesselVolume', () => {
  it('gives a barrel the volume of its cylinder', () => {
    const litres = vesselVolume(vesselById('barrel-55')) / 1_000_000
    expect(litres).toBeGreaterThan(205.0)
    expect(litres).toBeLessThan(205.2)
  })

  it('gives a box width times depth times height', () => {
    expect(vesselVolume(vesselById('box-eo'))).toBe(762 * 432 * 432)
  })
})

describe('the size catalogue', () => {
  it('uses the published inside sizes for the barrel and the E-container', () => {
    expect(vesselById('barrel-55')).toMatchObject({ innerDiameter: 546, innerHeight: 876 })
    expect(vesselById('box-e')).toMatchObject({ w: 1067, d: 737, h: 648 })
  })

  it('lists the sizes from smallest to largest', () => {
    const volumes = VESSELS.map(vesselVolume)
    expect(volumes).toEqual([...volumes].sort((a, b) => a - b))
    expect(VESSELS.map((v) => v.id)).toEqual(['box-eo', 'barrel-55', 'box-eh', 'box-e'])
  })
})
