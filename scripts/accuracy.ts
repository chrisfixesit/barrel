// Measure how close the reader's guesses are to items of known size.
//   AWS_PROFILE=... BEDROCK_REGION=us-east-1 AI_MODEL_ID=... node scripts/accuracy.ts [packs]
// Each item in docs/accuracy/items.json is asked for by name only, the way someone would type it,
// so every size that comes back is a guess. Writes docs/accuracy/results.json and prints a summary.
import { readFile, writeFile } from 'node:fs/promises'
import { bedrockReader } from '../server/model.ts'
import { validateItems } from '../server/validate.ts'

type Known = { ask: string; mm: [number, number, number]; g?: number; basis: string }
const set = process.argv[2] ?? 'items'
const known: Known[] = JSON.parse(await readFile(`docs/accuracy/${set}.json`, 'utf8'))
const read = bedrockReader()
const sorted = (sides: number[]) => [...sides].sort((a, b) => a - b)
const median = (values: number[]) => {
  const s = sorted(values)
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2
}

async function one(item: Known) {
  const { items } = validateItems(await read({ text: item.ask, images: [] }))
  const realVolume = item.mm[0] * item.mm[1] * item.mm[2]
  let volume = 0
  let weight = 0
  let weighed = items.length > 0
  for (const got of items) {
    volume += got.qty * (got.soft ? (got.volume ?? 0) : (got.w ?? 0) * (got.d ?? 0) * (got.h ?? 0))
    if (got.weight) weight += got.qty * got.weight
    else weighed = false
  }
  const single = items.length === 1 && items[0].qty === 1 && !items[0].soft ? items[0] : null
  return {
    ask: item.ask,
    real: { mm: item.mm, g: item.g ?? null },
    got: items.map((g) => ({ name: g.name, qty: g.qty, soft: g.soft, mm: g.soft ? null : [g.w, g.d, g.h], litres: g.soft ? (g.volume ?? 0) / 1e6 : null, g: g.weight ?? null, source: g.source })),
    volumeRatio: volume > 0 ? volume / realVolume : null,
    weightRatio: item.g && weighed && weight > 0 ? weight / item.g : null,
    sideRatios: single ? sorted([single.w!, single.d!, single.h!]).map((side, i) => side / sorted(item.mm)[i]) : null,
  }
}

const results: Awaited<ReturnType<typeof one>>[] = []
for (let i = 0; i < known.length; i += 5) results.push(...(await Promise.all(known.slice(i, i + 5).map(one))))
await writeFile(`docs/accuracy/${set === 'items' ? 'results' : set + '-results'}.json`, JSON.stringify({ model: process.env.BEDROCK_MODEL_ID ?? process.env.AI_MODEL_ID, ran: new Date().toISOString().slice(0, 10), results }, null, 2) + '\n')

const pct = (ratio: number) => `${ratio >= 1 ? '+' : ''}${Math.round((ratio - 1) * 100)}%`
for (const r of results) {
  console.log(`${r.ask.padEnd(50)} volume ${r.volumeRatio ? pct(r.volumeRatio).padStart(6) : '  none'}  weight ${r.weightRatio ? pct(r.weightRatio).padStart(6) : '     -'}  ${r.got.map((g) => `${g.qty}x ${g.soft ? g.litres + ' L soft' : g.mm!.join('x')}`).join('; ')}`)
}
function summary(label: string, ratios: number[]) {
  const off = ratios.map((r) => Math.abs(r - 1))
  const within = (limit: number) => off.filter((o) => o <= limit).length
  console.log(`${label}: ${ratios.length} measured | typical error ${Math.round(median(off) * 100)}% | within 10%: ${within(0.1)} | within 25%: ${within(0.25)} | within 50%: ${within(0.5)} | too big: ${ratios.filter((r) => r > 1).length}, too small: ${ratios.filter((r) => r < 1).length} | worst ${pct(Math.max(...ratios))} and ${pct(Math.min(...ratios))}`)
}
console.log()
summary('Volume', results.flatMap((r) => (r.volumeRatio ? [r.volumeRatio] : [])))
summary('Each side', results.flatMap((r) => r.sideRatios ?? []))
summary('Weight', results.flatMap((r) => (r.weightRatio ? [r.weightRatio] : [])))
console.log(`No size came back: ${results.filter((r) => !r.volumeRatio).length}`)
