import { describe, expect, it } from 'vitest'
import { ADDRESS_CAP, DAILY_CAP, DEVICE_CAP, EVERYONE, checkAndCount, memoryStore } from './cap'

const DAY = '2027-01-05'

describe('checkAndCount', () => {
  it('allows the 15th read from one phone and refuses the 16th', async () => {
    const store = memoryStore()
    for (let n = 1; n <= DEVICE_CAP; n++) expect(await checkAndCount(store, 'phone-a', DAY)).toBe('ok')
    expect(await checkAndCount(store, 'phone-a', DAY)).toBe('device-cap')
  })

  it('refuses everyone once the day has had 300 reads', async () => {
    const store = memoryStore()
    for (let n = 0; n < DAILY_CAP; n++) expect(await checkAndCount(store, `phone-${n}`, DAY)).toBe('ok')
    expect(await checkAndCount(store, 'new-phone', DAY)).toBe('daily-cap')
  })

  it('does not count a refused read', async () => {
    const store = memoryStore()
    for (let n = 0; n < DEVICE_CAP + 3; n++) await checkAndCount(store, 'phone-a', DAY, 'ip:home')
    expect(store.reads(DAY, 'phone-a')).toBe(DEVICE_CAP)
    expect(store.reads(DAY, 'ip:home')).toBe(DEVICE_CAP)
    expect(store.reads(DAY, EVERYONE)).toBe(DEVICE_CAP)
  })

  it('starts fresh on a new day', async () => {
    const store = memoryStore()
    for (let n = 0; n < DEVICE_CAP; n++) await checkAndCount(store, 'phone-a', DAY)
    expect(await checkAndCount(store, 'phone-a', '2027-01-06')).toBe('ok')
  })

  it('stops one address that keeps changing its phone id', async () => {
    const store = memoryStore()
    for (let n = 0; n < ADDRESS_CAP; n++) expect(await checkAndCount(store, `made-up-${n}`, DAY, 'ip:one')).toBe('ok')
    expect(await checkAndCount(store, 'made-up-again', DAY, 'ip:one')).toBe('device-cap')
    expect(await checkAndCount(store, 'someone-else', DAY, 'ip:two')).toBe('ok')
  })

  it('counts a read with no known address against the phone and the day only', async () => {
    const store = memoryStore()
    expect(await checkAndCount(store, 'phone-a', DAY, null)).toBe('ok')
    expect([...store.counts.keys()].sort()).toEqual([`${DAY}|${EVERYONE}`, `${DAY}|phone-a`])
  })
})
