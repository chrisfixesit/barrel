import { toGrams, toMm } from '../src/units.ts'
import type { LengthUnit, WeightUnit } from '../src/units.ts'
import { sizeFor } from './sizes.ts'

const MM_PER_FOOT = 304.8
const MM3_PER_LITRE = 1_000_000
/** Room for the carton or wrap around a pack: 5 mm on every face. */
const CARTON_MM = 10
const MAX_PIECES = 1000
/** A given layout is dropped when its longest side is more than this many times the most compact one's. */
const TOO_LONG = 1.5
/** A retail box around an appliance: a twentieth longer on each side, plus 25 mm of padding. */
const BOX_SCALE = 1.05
const BOX_MM = 25
/** The least room a container takes for what it holds: its neck, handle, headspace and the corners of its box. */
const ROOM_FOR_CONTENTS = 1.5
/**
 * The room a bag of dry goods takes for its weight, lying flat: 1.5 litres a kilogram for rice, flour, sugar and beans
 * (listed bags run from 1.3 to 2.2), and 2.5 for kibble and other light goods.
 */
const BAG_MM3_PER_GRAM = 1500
const LIGHT_BAG_MM3_PER_GRAM = 2500
/** Things that nest, where a stack is rightly sized as a single thing. */
const NESTS = /\b(cups?|plates?|bowls?|buckets?)\b/i
/** A name that says several pieces are sold together: a case of something, a box of 6, a 12-pack. */
const PACK_NAME = /\bcases? of\b|\b(box|pack|bundle)e?s? of \d+\b|\b\d+[- ]?(pack|pk|count|ct)\b/i
/** A piece weighing more than this many times the liquid it holds was given the weight of its whole pack. */
const HEAVY_FOR_CONTENTS = 2
const MM3_PER: Record<string, number> = { 'fl oz': 29_573.5, gal: 3_785_412, qt: 946_353, pt: 473_176, l: 1_000_000, ml: 1_000 }

type Counts = [number, number, number]

/** How the pieces of a pack sit: how many across, how many deep, how many layers. */
function layout(pack: unknown): Counts | undefined {
  if (!Array.isArray(pack) || pack.length !== 3) return undefined
  if (!pack.every((count) => Number.isInteger(count) && count >= 1)) return undefined
  if (pack[0] * pack[1] * pack[2] > MAX_PIECES) return undefined
  return pack as Counts
}

/** The layout of that many pieces that makes the most compact box: the shortest longest side, then the fewest layers. */
function compact(pieces: number, sides: number[]): Counts {
  let best: Counts = [pieces, 1, 1]
  let bestLongest = Infinity
  for (let layers = 1; layers <= pieces; layers++) {
    if (pieces % layers) continue
    for (let across = 1; across <= pieces / layers; across++) {
      if ((pieces / layers) % across) continue
      const counts: Counts = [across, pieces / layers / across, layers]
      const longest = Math.max(...counts.map((count, i) => count * sides[i]))
      if (longest < bestLongest) [best, bestLongest] = [counts, longest]
    }
  }
  return best
}

/** One piece's sides and what the model said about the pack give the counts to multiply by, or nothing if it cannot be trusted. */
function countsFor(pieces: unknown, pack: unknown, sides: number[]): Counts | undefined {
  if (pieces === undefined) return pack === undefined ? [1, 1, 1] : layout(pack)
  if (!Number.isInteger(pieces) || (pieces as number) < 1 || (pieces as number) > MAX_PIECES) return undefined
  const tight = compact(pieces as number, sides)
  const said = layout(pack)
  if (!said || said[0] * said[1] * said[2] !== pieces) return tight
  // A layout that strings the pieces out in a line (three jugs stacked on end) is not how a pack is sold.
  const longest = (counts: Counts) => Math.max(...counts.map((count, i) => count * sides[i]))
  return longest(said) > TOO_LONG * longest(tight) ? tight : said
}

/** An amount of liquid written in a name: "1 gallon", "750 ml", "64 fl oz", "one-gallon". Plain "oz" is a weight, so it is left out. */
const NAMED_AMOUNT = /(\d+(?:\.\d+)?|one|a)[\s-]*(fl\.? ?oz|gallons?|gal|quarts?|qt|pints?|pt|litres?|liters?|l|ml)\b/i
const NAMED_UNIT: Record<string, string> = { g: 'gal', q: 'qt', p: 'pt', f: 'fl oz', m: 'ml', l: 'l' }

/** How much a thing holds going by its name, in cubic millimetres, or 0 when the name gives no amount. */
function namedAmount(name: unknown): number {
  const found = typeof name === 'string' ? NAMED_AMOUNT.exec(name) : null
  if (!found) return 0
  const amount = /^\d/.test(found[1]) ? Number(found[1]) : 1
  return amount * MM3_PER[NAMED_UNIT[found[2][0].toLowerCase()]]
}

const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)
const unitOf = (value: unknown) => (typeof value === 'string' ? value.trim().toLowerCase() : '')

function length(value: number, unit: string): number | undefined {
  if (unit === 'ft') return Math.round(value * MM_PER_FOOT * 10) / 10
  if (unit === 'mm' || unit === 'cm' || unit === 'in') return toMm(value, unit as LengthUnit)
  return undefined
}

/**
 * The model reads sizes and weights as they are printed, with their unit, and this
 * turns them into millimetres, grams and cubic millimetres. The sums are done here
 * and not by the model, which reads well and multiplies badly.
 * Anything it cannot convert is left off, so the checks that follow report it.
 *
 * A pack with no printed size comes as the size of one piece, how many pieces, and how
 * they sit, and the pack's size is worked out here for the same reason. When the layout
 * does not add up to the count, the count wins and a compact layout is chosen.
 *
 * Two more checks apply to guessed sizes only, never to a printed one: a container is
 * grown if it could not hold what it says it holds, and an appliance gets its retail box.
 */
export function toMetric(entry: unknown): unknown {
  if (typeof entry !== 'object' || entry === null) return entry
  const { w, d, h, unit, pieces, pack, contents, contentsUnit, boxed, light, litres, weight, weightUnit, ...rest } = entry as Record<string, unknown>
  const item: Record<string, unknown> = { ...rest }
  const guessed = rest.source !== 'order'

  // A kind of thing with a researched size takes that size, and its researched weight when there is one.
  const known = guessed && rest.soft !== true && pieces === undefined ? sizeFor(rest.name) : undefined
  if (known) {
    ;[item.w, item.d, item.h] = [known.w, known.d, known.h]
    const own = unitOf(weightUnit)
    if (known.weight > 0) item.weight = known.weight
    else if (isNumber(weight) && (own === 'g' || own === 'kg' || own === 'lb' || own === 'oz')) item.weight = toGrams(weight, own as WeightUnit)
    return item
  }

  // How much liquid one piece holds, in cubic millimetres.
  const amount = typeof contents === 'string' && contents.trim() !== '' ? Number(contents) : contents
  const holds = isNumber(amount) && amount > 0 ? amount * (MM3_PER[unitOf(contentsUnit)] ?? 0) : 0

  // How many pieces the weight is for: one, unless this is a pack given as one piece and a count.
  let pieceCount: number | undefined = pieces === undefined ? 1 : undefined

  if (isNumber(w) && isNumber(d) && isNumber(h)) {
    const sides = [w, d, h].map((side) => length(side, unitOf(unit)))
    if (sides.every((side) => side !== undefined)) {
      let piece = sides as number[]

      // A guessed bottle or jug cannot be smaller than what it says it holds: grow it, keeping its shape.
      const room = piece[0] * piece[1] * piece[2]
      // When the model gave no amount, one written in the name will do: a 1 gallon can holds a gallon.
      const fits = holds || namedAmount(rest.name)
      if (guessed && fits > 0 && room < fits * ROOM_FOR_CONTENTS) {
        const grow = Math.cbrt((fits * ROOM_FOR_CONTENTS) / room)
        piece = piece.map((side) => side * grow)
      }

      const counts = countsFor(pieces, pack, piece)
      if (counts) {
        const inPack = counts[0] * counts[1] * counts[2]
        if (pieces !== undefined) pieceCount = inPack
        let outer = piece.map((side, i) => side * counts[i] + (inPack === 1 ? 0 : CARTON_MM))
        // A guessed appliance is sized on its own, and travels in a box that is bigger.
        if (guessed && boxed === true && inPack === 1) outer = outer.map((side) => side * BOX_SCALE + BOX_MM)
        ;[item.w, item.d, item.h] = outer.map((side) => Math.round(side * 10) / 10)
      }
    }
  }

  if (isNumber(litres)) item.volume = Math.round(litres * MM3_PER_LITRE)
  // A bag of dry goods is sized by its three sides, which is easier to judge than its litres.
  else if (rest.soft === true && rest.bag === true && isNumber(item.w) && isNumber(item.d) && isNumber(item.h)) item.volume = Math.round(item.w * item.d * item.h)
  // A soft size is for the whole thing as given, so its weight is too.
  if (isNumber(litres) && !isNumber(w)) pieceCount = 1

  const grams = unitOf(weightUnit)
  if (pieceCount && isNumber(weight) && (grams === 'g' || grams === 'kg' || grams === 'lb' || grams === 'oz')) {
    const one = toGrams(weight, grams as WeightUnit)
    const liquid = holds / 1000
    // A guessed piece weighing over twice the liquid in it was given the whole pack's weight, so it is not multiplied.
    const whole = guessed && liquid > 0 && pieceCount > 1 && one > HEAVY_FOR_CONTENTS * liquid
    item.weight = whole ? one : toGrams(weight * pieceCount, grams as WeightUnit)
    // A guessed drink cannot weigh less than the liquid in it, at a gram a millilitre.
    if (guessed && liquid > 0) item.weight = Math.max(item.weight as number, Math.round(liquid * pieceCount))
  }

  // A guessed bag is sized from its weight, which the model reads well. It scales a bag's sides badly.
  if (guessed && rest.bag === true && rest.soft === true && isNumber(item.weight)) {
    item.volume = Math.round(item.weight * (light === true ? LIGHT_BAG_MM3_PER_GRAM : BAG_MM3_PER_GRAM))
  }
  // A guessed pack that came with no count of pieces and no layout was probably sized as one piece, so the person is asked to check it.
  if (guessed && rest.soft !== true && pieces === undefined && !layout(pack) && typeof rest.name === 'string' && PACK_NAME.test(rest.name) && !NESTS.test(rest.name)) item.onePiece = true

  return item
}
