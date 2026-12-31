/**
 * Things a shipper may refuse, charge extra for, or want declared.
 * A fixed list: the reader may tag an item with these and nothing else.
 */
export const CHECKS = ['loose-battery', 'big-battery', 'battery', 'aerosol', 'flammable', 'perishable', 'bleach', 'glass'] as const

export type Check = (typeof CHECKS)[number]

/** Keep the tags we know, once each, in the list's own order. */
export function knownChecks(raw: unknown): Check[] {
  if (!Array.isArray(raw)) return []
  return CHECKS.filter((check) => raw.includes(check))
}
