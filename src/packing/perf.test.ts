import { expect, it } from 'vitest'
import { packLoad } from './load'
import { rigid } from './testkit'
import { vesselById } from '../catalogue/vessels'

it('packs 8,000 units into a barrel in under three seconds', () => {
  const lines = Array.from({ length: 40 }, (_, n) => rigid(`line-${n}`, 100, 80, 60, 200))
  const started = performance.now()
  const load = packLoad([vesselById('barrel-55')], lines, [])
  expect(performance.now() - started).toBeLessThan(3000)
  expect(load.perVessel[0].placed.length).toBeGreaterThan(300)
})
