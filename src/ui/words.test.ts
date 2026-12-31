import { describe, expect, it } from 'vitest'
import { answerText, closeFitLines, leftOutLines, sizeText, suggestionText, totalsText } from './words'
import { vesselById } from '../catalogue/vessels'
import { rigid, soft } from '../packing/testkit'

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
      'Air fryer only just fits across. Barrels differ by about an inch, so measure the inside of yours.',
      'Box fan is within an inch of going in. Some barrels are wider: measure the inside of yours and change the size if it is.',
    ])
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
