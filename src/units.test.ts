import { describe, expect, it } from 'vitest'
import { formatLength, formatVolume, formatWeight, fromMm, toGrams, toMm } from './units'

describe('units', () => {
  it('converts inches to millimetres', () => {
    expect(toMm(22.5, 'in')).toBe(571.5)
  })

  it('converts centimetres to millimetres', () => {
    expect(toMm(60, 'cm')).toBe(600)
  })

  it('formats a length in inches', () => {
    expect(formatLength(571.5, 'imperial')).toBe('22.5 in')
  })

  it('formats a length in centimetres', () => {
    expect(formatLength(851, 'metric')).toBe('85.1 cm')
  })

  it('converts pounds to whole grams', () => {
    expect(toGrams(10, 'lb')).toBe(4536)
  })

  it('survives a trip through inches within a millimetre', () => {
    const inches = fromMm(851, 'imperial')
    expect(Math.abs(toMm(inches, 'in') - 851)).toBeLessThan(1)
  })

  it('formats a weight in pounds and in kilograms', () => {
    expect(formatWeight(4536, 'imperial')).toBe('10 lb')
    expect(formatWeight(4536, 'metric')).toBe('4.5 kg')
  })

  it('formats a volume in cubic feet and in litres', () => {
    expect(formatVolume(218_681_215, 'metric')).toBe('219 L')
    expect(formatVolume(218_681_215, 'imperial')).toBe('7.7 cu ft')
  })
})
