// Try the reader by hand against the model set in AI_MODEL_ID (or BEDROCK_MODEL_ID).
//   AWS_PROFILE=... BEDROCK_REGION=us-east-1 AI_MODEL_ID=... node scripts/try-reader.ts "4 bags of rice" [screenshot.jpg ...]
// Prints what the model returned after the same checks the app applies.
import { readFile } from 'node:fs/promises'
import { bedrockReader } from '../server/model.ts'
import { validateItems } from '../server/validate.ts'

const [text, ...files] = process.argv.slice(2)
const images = await Promise.all(files.map(async (file) => (await readFile(file)).toString('base64')))
const started = Date.now()
const raw = await bedrockReader()({ text: text || undefined, images })
const { items, notes } = validateItems(raw)
console.log(`${process.env.BEDROCK_MODEL_ID ?? process.env.AI_MODEL_ID}: ${items.length} items in ${Date.now() - started} ms`)
for (const item of items) {
  const size = item.soft ? `${Math.round((item.volume ?? 0) / 1e6)} L soft` : `${item.w} x ${item.d} x ${item.h} mm`
  console.log(`  ${item.qty} x ${item.name} | ${size} | ${item.weight ?? '?'} g | ${item.source}`)
}
for (const note of notes) console.log(`  note: ${note}`)
