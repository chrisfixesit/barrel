import { describe, expect, it } from 'vitest'
import { DAILY_CAP, DEVICE_CAP, checkAndCount } from './cap'
import type { CapStore } from './cap'

function memoryStore(): CapStore & { counts: Map<string, number> } {
  const counts = new Map<string, number>()
  const key = (day: string, device: string) => `${day}|${device}`
  return {
    counts,
    async get(day, device) { return counts.get(key(day, device)) ?? 0 },
    async total(day) {
      let sum = 0
      for (const [k, n] of counts) if (k.startsWith(`${day}|`)) sum += n
      return sum
    },
    async add(day, device) { counts.set(key(day, device), (counts.get(key(day, device)) ?? 0) + 1) },
  }
}

const DAY = '2027-01-05'

describe('checkAndCount', () => {
  it('allows the 15th read from one phone and refuses the 16th', async () => {
    const store = memoryStore()
    for (let n = 1; n <= DEVICE_CAP - 1; n++) expect(await checkAndCount(store, 'phone-a', DAY)).toBe('ok')
    expect(await checkAndCount(store, 'phone-a', DAY)).toBe('ok')
    expect(await checkAndCount(store, 'phone-a', DAY)).toBe('device-cap')
  })

  it('refuses everyone once the day has had 300 reads', async () => {
    const store = memoryStore()
    for (let n = 0; n < DAILY_CAP; n++) await store.add(DAY, `phone-${n}`)
    expect(await checkAndCount(store, 'new-phone', DAY)).toBe('daily-cap')
  })

  it('does not count a refused read', async () => {
    const store = memoryStore()
    for (let n = 0; n < DEVICE_CAP; n++) await checkAndCount(store, 'phone-a', DAY)
    await checkAndCount(store, 'phone-a', DAY)
    expect(await store.get(DAY, 'phone-a')).toBe(DEVICE_CAP)
  })

  it('starts fresh on a new day', async () => {
    const store = memoryStore()
    for (let n = 0; n < DEVICE_CAP; n++) await checkAndCount(store, 'phone-a', DAY)
    expect(await checkAndCount(store, 'phone-a', '2027-01-06')).toBe('ok')
  })
})
