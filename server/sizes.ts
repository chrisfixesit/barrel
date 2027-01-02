/**
 * Researched retail-box sizes for things people often ship, in millimetres and grams.
 * The kind is told from the item's name here, not by the model, because the model's own guess
 * for an appliance is often out by half or more. Sources are the listings in docs/research.
 * A weight of 0 means none was published, so the model's own guess is kept.
 */
export type Sized = { w: number; d: number; h: number; weight: number; match: RegExp }

export const KINDS: Record<string, Sized> = {
  'microwave-small': { w: 425, d: 527, h: 330, weight: 12701, match: /^(?!.*(over.the.range|\b(1\.[2-9]|2\.\d) ?cu)).*\bmicrowave\b/i },
  'box-fan': { w: 119, d: 532, h: 566, weight: 0, match: /\bbox fan\b/i },
  'pedestal-fan': { w: 157, d: 545, h: 658, weight: 5557, match: /\b(pedestal|stand|standing) fan\b/i },
  blender: { w: 399, d: 269, h: 211, weight: 4323, match: /^(?!.*\b(immersion|hand|personal|portable|bottle)\b).*\bblender\b/i },
  'rice-cooker': { w: 239, d: 239, h: 249, weight: 2132, match: /\brice cooker\b/i },
  kettle: { w: 183, d: 222, h: 219, weight: 1134, match: /\bkettle\b(?! corn)/i },
  toaster: { w: 235, d: 356, h: 260, weight: 2041, match: /\btoaster\b(?! oven)/i },
  'air-fryer': { w: 332, d: 364, h: 411, weight: 6300, match: /^(?!.*\boven\b).*\bair ?fryer\b/i },
  'slow-cooker': { w: 384, d: 381, h: 246, weight: 0, match: /\bslow cooker\b|\bcrock-?pot\b/i },
  iron: { w: 306, d: 148, h: 125, weight: 0, match: /\b(steam|clothes|electric) iron\b/i },
  'stand-mixer': { w: 419, d: 282, h: 427, weight: 11544, match: /\bstand mixer\b/i },
  'tv-32': { w: 800, d: 518, h: 122, weight: 5220, match: /^(?=.*\b(tv|television)\b).*\b32\b/i },
  'tv-55': { w: 1397, d: 864, h: 140, weight: 16329, match: /^(?=.*\b(tv|television)\b).*\b55\b/i },
  laptop: { w: 483, d: 318, h: 89, weight: 3180, match: /\b(laptop|chromebook|macbook)\b/i },
  tablet: { w: 279, d: 203, h: 76, weight: 910, match: /\bipad\b|^(?!.*\b(dishwasher|vitamin|chlorine|cleaning)\b).*\btablet\b/i },
  phone: { w: 178, d: 102, h: 25, weight: 454, match: /\b(smartphone|iphone|cell ?phone|mobile phone)\b|^(a |an |one )?phone$/i },
  router: { w: 279, d: 203, h: 127, weight: 1360, match: /\b(wi-?fi|wireless|internet) router\b/i },
  headphones: { w: 267, d: 216, h: 102, weight: 910, match: /\b(headphones|headset)\b/i },
  earbuds: { w: 102, d: 102, h: 51, weight: 454, match: /\b(earbuds|airpods)\b/i },
  'power-bank': { w: 203, d: 114, h: 51, weight: 454, match: /\bpower ?bank\b/i },
  printer: { w: 483, d: 406, h: 267, weight: 8390, match: /^(?!.*\b(laser|3d|label|photo)\b).*\bprinter\b/i },
  'games-console': { w: 432, d: 356, h: 178, weight: 0, match: /\b(ps5|playstation|xbox)\b/i },
}

/** A thing that goes with one of these is not the thing itself: a phone case, a laptop bag, a printer cartridge. */
const GOES_WITH = /\b(case|cover|bag|sleeve|backpack|charger|cable|cord|adapter|stand|mount|holder|protector|remote|controller|game|games|ink|toner|cartridge|paper|filter|part|parts|replacement|accessory|accessories|skin|strap|band|dock|keyboard|mouse|pen|stylus)\b/i

/** The researched size for a thing going by its name, or nothing when the name is not plainly one of the kinds. */
export function sizeFor(name: unknown): Sized | undefined {
  if (typeof name !== 'string' || GOES_WITH.test(name)) return undefined
  return Object.values(KINDS).find((kind) => kind.match.test(name))
}
