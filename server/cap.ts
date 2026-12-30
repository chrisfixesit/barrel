/** Reads allowed per phone per day, and for everyone per day. */
export const DEVICE_CAP = 15
export const DAILY_CAP = 300

/** Where read counts are kept. The route uses the database; tests use memory. */
export interface CapStore {
  get(day: string, device: string): Promise<number>
  total(day: string): Promise<number>
  add(day: string, device: string): Promise<void>
}

/**
 * Decide whether one more read is allowed and, if so, count it.
 * A refused read is never counted.
 */
export async function checkAndCount(store: CapStore, device: string, day: string): Promise<'ok' | 'device-cap' | 'daily-cap'> {
  if ((await store.total(day)) >= DAILY_CAP) return 'daily-cap'
  if ((await store.get(day, device)) >= DEVICE_CAP) return 'device-cap'
  await store.add(day, device)
  return 'ok'
}
