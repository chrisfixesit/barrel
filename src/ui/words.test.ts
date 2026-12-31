import { describe, expect, it } from 'vitest'
import { answerText, closeFitLines, heavyText, leftOutLines, sizeText, suggestionText, totalsText } from './words'
import { vesselById } from '../catalogue/vessels'
import { rigid, soft } from '../packing/testkit'

describe('answerText', () => {
  it('does not call an empty barrel a fit', () => {
    expect(answerText('fits', true)).toBe('Nothing packed yet')
    expect(answerText('fits')).toBe('Fits, with room to spare')
  })
})

describe('the answer in words', () => {
  it('has one plain sentence for each verdict', () => {
    expect(answerText('fits')).toBe('Fits, with room to spare')
    expect(answerText('tight')).toBe('Fits, but tight')
    expect(answerText('over')).toBe("Doesn't all fit")
  })

  it('names what is left out, how many, and why', () => {
    const lines = leftOutLines(
      [rigid('a', 1, 1, 1, 5, { name: 'Cereal box' }), rigid('b', 1, 1, 1, 1, { name: 'Ladder' })],
      [soft('c', 1, 2, { name: 'Towels' })],
      [
        { itemId: 'a', unit: 3, reason: 'no-space' },
        { itemId: 'a', unit: 4, reason: 'no-space' },
        { itemId: 'b', unit: 0, reason: 'too-big' },
        { itemId: 'c', unit: 1, reason: 'no-space' },
      ],
    )
    expect(lines).toEqual(['2 × Cereal box: no room left', '1 × Ladder: too big to go in', '1 × Towels: no room left'])
  })

  it('describes a barrel and a box by their inside size', () => {
    expect(sizeText(vesselById('barrel-55'), 'imperial')).toBe('21.5 in across, 34.5 in tall')
    expect(sizeText(vesselById('box-eo'), 'imperial')).toBe('30 × 17 × 17 in')
  })

  it('asks for a tape measure when the barrel width decides it', () => {
    const items = [rigid('a', 1, 1, 1, 1, { name: 'Air fryer' }), rigid('b', 1, 1, 1, 1, { name: 'Box fan' })]
    expect(closeFitLines(items, [{ itemId: 'a', kind: 'just-fits' }, { itemId: 'b', kind: 'just-misses' }])).toEqual([
      'Air fryer only just fits across. Barrels differ by about an inch, and the rim can be narrower than the body, so measure the opening of yours.',
      'Box fan is within an inch of going in. Some barrels are wider: measure the opening of yours and change the size if it is.',
    ])
  })

  it('says when a barrel is getting heavy and no limit is set', () => {
    const barrel = vesselById('barrel-55')
    expect(heavyText(barrel, 90_000, 'imperial')).toBeNull()
    expect(heavyText(barrel, 108_862, 'imperial')).toBe('About 240 lb. Shippers rarely publish a limit for a barrel, but around 250 lb is common. Ask yours, and set the limit above if they give one.')
    expect(heavyText({ ...barrel, maxWeight: 150_000 }, 140_000, 'imperial')).toBeNull()
    expect(heavyText(vesselById('box-e'), 140_000, 'imperial')).toBeNull()
    expect(heavyText(barrel, 108_862, 'imperial', false)).toBe('About 240 lb. Shippers rarely publish a limit for a barrel, but around 250 lb is common. Ask yours.')
  })

  it('says what would hold the rest', () => {
    expect(suggestionText({ vessel: vesselById('box-eh'), holdsAll: true })).toBe("What's left fits in one more: EH container.")
    expect(suggestionText({ vessel: vesselById('box-e'), holdsAll: false })).toBe(
      "No single size holds all of what's left. The largest is: E-container.",
    )
  })

  it('totals the list in things and weight', () => {
    expect(totalsText([rigid('a', 1, 1, 1, 3, { weight: 1000 })], [soft('c', 1, 2, { weight: 500 })], 'metric')).toBe('5 things, about 4 kg')
    expect(totalsText([rigid('a', 1, 1, 1, 1, { weight: 0 })], [], 'imperial')).toBe('1 thing')
  })
})
