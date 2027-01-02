import { describe, expect, it } from 'vitest'
import { KINDS, sizeFor } from './sizes'

describe('sizeFor', () => {
  it.each([
    ['a microwave', 'microwave-small'],
    ['Frigidaire 0.9 cu ft countertop microwave', 'microwave-small'],
    ['TCL 32 inch TV', 'tv-32'],
    ['55 in television', 'tv-55'],
    ['iPhone', 'phone'],
    ['phone', 'phone'],
    ['2 laptops'.slice(2, -1), 'laptop'],
    ['PlayStation 5', 'games-console'],
    ['Crock-Pot 7 qt slow cooker', 'slow-cooker'],
    ['Ninja 4 qt air fryer', 'air-fryer'],
    ['iPad', 'tablet'],
    ['Black+Decker steam iron', 'iron'],
  ])('knows "%s"', (name, kind) => {
    expect(sizeFor(name)).toBe(KINDS[kind])
  })

  it.each([
    'mini fridge', 'toaster oven', '65 inch TV', '43 inch TV', 'phone case', 'laptop bag', 'iPhone charger', 'PS5 controller',
    'Xbox game', 'dishwasher tablets', 'vitamin tablets', 'kettle corn', 'cast iron skillet', 'over-the-range microwave',
    '1.6 cu ft microwave', 'immersion blender', 'air fryer toaster oven', 'printer paper', 'ink for printer', 'hair dryer', 'TV stand for 55 inch', 'ceiling fan',
  ])('does not take "%s" for something it knows', (name) => {
    expect(sizeFor(name)).toBeUndefined()
  })
})
