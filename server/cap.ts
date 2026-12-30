/** Reads allowed per day: for one phone, for one network address, and for everyone together. */
export const DEVICE_CAP = 15
export const ADDRESS_CAP = 60
export const DAILY_CAP = 300

export type Caps = { device: number; address: number; daily: number }
export const CAPS: Caps = { device: DEVICE_CAP, address: ADDRESS_CAP, daily: DAILY_CAP }

export type Verdict = 'ok' | 'device-cap' | 'daily-cap'

/** The key that holds everyone's reads for a day. No phone or address can have it. */
export const EVERYONE = '*'

/**
 * Where read counts are kept. `take` decides and counts in one step, so two reads
 * arriving together cannot both slip under a limit. The route uses the database,
 * where one function does this under a lock; tests use memory.
 */
export interface CapStore {
  take(day: string, device: string, address: string | null, caps: Caps): Promise<Verdict>
}

/**
 * The rules, written once in plain code. The database function `take_read` follows
 * the same order: the day's limit, then the phone's, then the address's.
 * A refused read is never counted.
 */
export function memoryStore(): CapStore & { counts: Map<string, number>; reads(day: string, key: string): number } {
  const counts = new Map<string, number>()
  const reads = (day: string, key: string) => counts.get(`${day}|${key}`) ?? 0
  return {
    counts,
    reads,
    async take(day, device, address, caps) {
      if (reads(day, EVERYONE) >= caps.daily) return 'daily-cap'
      if (reads(day, device) >= caps.device) return 'device-cap'
      if (address !== null && reads(day, address) >= caps.address) return 'device-cap'
      for (const key of [EVERYONE, device, address]) {
        if (key !== null) counts.set(`${day}|${key}`, reads(day, key) + 1)
      }
      return 'ok'
    },
  }
}

/** Decide whether one more read is allowed and, if so, count it. */
export function checkAndCount(store: CapStore, device: string, day: string, address: string | null = null): Promise<Verdict> {
  return store.take(day, device, address, CAPS)
}
