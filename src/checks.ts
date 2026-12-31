import { CHECKS, knownChecks } from '../server/checks'
import type { Check } from '../server/checks'
import type { RigidItem, SoftItem } from './packing/types'

/** What the name alone gives away, for items typed in by hand and lists saved before tags existed. */
const BY_NAME: Record<Check, RegExp> = {
  'loose-battery': /power ?bank|portable charger|spare batter|battery pack|jump starter/i,
  'big-battery': /power station|e-?bike|electric (bike|bicycle|scooter)|hoverboard/i,
  battery: /\b(i?phones?|cell ?phones?|laptops?|macbook|chromebook|tablets?|ipad|kindle|smart ?watch(es)?|earbuds|airpods|headphones|bluetooth speakers?|nintendo switch|steam deck|drones?|cordless)\b/i,
  aerosol: /aerosol|spray (can|paint)|hair ?spray|spray deodorant|air freshener|(bug|insect|fly) spray|spray sunscreen/i,
  flammable: /perfume|cologne|eau de|nail polish|hand saniti[sz]er|lighter fluid|rubbing alcohol/i,
  perishable: /\b(frozen|chilled|refrigerated)\b|\b(fresh|raw) (meat|fish|chicken|fruit|vegetables|produce|milk|bread)|\b(eggs|yogurt|yoghurt|ice cream)\b/i,
  bleach: /\bbleach\b/i,
  glass: /\b(tv|television|monitor|glass|glassware|mirror)\b/i,
}

/** A case, stand or cable for a phone or a television has no battery and no screen of its own. */
const ACCESSORY = /\b(case|cover|cable|stand|holder|mount|sleeve|bag|screen protector|remote)\b/i

/** What to say about each kind. Never "banned": rules differ from shipper to shipper. */
const WORDS: Record<Check, string> = {
  'loose-battery': 'a loose lithium battery. Many shippers refuse these or charge extra.',
  'big-battery': 'a large lithium battery. Most shippers treat one over 100 Wh as dangerous goods.',
  battery: 'a lithium battery inside. Tell your shipper. Most take these, and some charge a fee.',
  aerosol: 'a spray can. Most shippers refuse aerosols.',
  flammable: 'a liquid that burns easily. Many shippers refuse it.',
  perishable: 'food that spoils. A barrel spends weeks at sea with no cooling, and shippers refuse perishables.',
  bleach: 'bleach. Some shippers take it and some refuse it as corrosive.',
  glass: 'glass or a screen. Shippers warn against glass in a barrel, so pack it well and ask what is covered.',
}

/** Usually refused outright. The rest are taken by most shippers once they know. */
const FIRM: readonly Check[] = ['loose-battery', 'big-battery', 'aerosol', 'flammable', 'perishable']

/** The reader's tags plus what the name says. Only the strongest battery warning is kept. */
export function checksFor(item: { name: string; check?: readonly string[] }): Check[] {
  const tagged = knownChecks(item.check)
  const accessory = ACCESSORY.test(item.name)
  const byName = (check: Check) => BY_NAME[check].test(item.name) && !(accessory && (check === 'battery' || check === 'glass'))
  const found = CHECKS.filter((check) => tagged.includes(check) || byName(check))
  const strongest = found.find((check) => check.endsWith('battery'))
  return found.filter((check) => !check.endsWith('battery') || check === strongest)
}

/** 'firm' when a shipper is likely to refuse the item, 'ask' when it only needs mentioning, null otherwise. */
export function checkTier(item: { name: string; check?: readonly string[] }): 'firm' | 'ask' | null {
  const found = checksFor(item)
  if (found.length === 0) return null
  return found.some((check) => FIRM.includes(check)) ? 'firm' : 'ask'
}

/** One line per kind of warning, naming every item it applies to, the likely refusals apart from the rest. */
export function checkLines(rigid: RigidItem[], soft: SoftItem[]): { firm: string[]; ask: string[] } {
  const names = new Map<Check, string[]>()
  for (const item of [...rigid, ...soft])
    for (const check of checksFor(item)) names.set(check, [...(names.get(check) ?? []), item.name])
  const lines = (wanted: (check: Check) => boolean) =>
    CHECKS.filter((check) => names.has(check) && wanted(check)).map((check) => `${names.get(check)!.join(', ')}: ${WORDS[check]}`)
  return { firm: lines((check) => FIRM.includes(check)), ask: lines((check) => !FIRM.includes(check)) }
}
