import { checkAndCount } from './cap.ts'
import type { CapStore, Verdict } from './cap.ts'
import { validateItems } from './validate.ts'
import type { ReadItem } from './validate.ts'

/** Whatever turns words and screenshots into raw items. The route uses the model; tests use a stand-in. */
export type Reader = (input: { text?: string; images: string[] }) => Promise<unknown>

export type ReadDeps = { store: CapStore; read: Reader; today(): string; log?(message: string): void }

export type ReadReply =
  | { status: 200; body: { items: ReadItem[]; notes: string[] } }
  | { status: 400; body: { error: 'bad-request' } }
  | { status: 429; body: { reason: 'device-cap' | 'daily-cap' } }
  | { status: 502; body: { error: 'reader' } }
  | { status: 503; body: { error: 'counter' } }

const MAX_TEXT = 2000
const MAX_IMAGES = 4
/** The phone shrinks each screenshot to about 400 kB; base64 makes that about 534,000 characters. */
const MAX_IMAGE_CHARS = 600_000
const DEVICE_ID = /^[A-Za-z0-9-]{8,64}$/
const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/

type ReadRequest = { text?: string; images: string[]; deviceId: string }

/** Check what the phone sent. Anything out of shape is refused before it costs a read. */
function parseRequest(raw: unknown): ReadRequest | null {
  if (typeof raw !== 'object' || raw === null) return null
  const body = raw as Record<string, unknown>

  if (typeof body.deviceId !== 'string' || !DEVICE_ID.test(body.deviceId)) return null

  let text: string | undefined
  if (body.text !== undefined && body.text !== null) {
    if (typeof body.text !== 'string' || body.text.length > MAX_TEXT) return null
    text = body.text.trim() || undefined
  }

  const images = body.images ?? []
  if (!Array.isArray(images) || images.length > MAX_IMAGES) return null
  for (const image of images) {
    if (typeof image !== 'string' || image.length > MAX_IMAGE_CHARS || !BASE64.test(image)) return null
  }

  if (!text && images.length === 0) return null
  return { text, images: images as string[], deviceId: body.deviceId }
}

/**
 * Pull the list of items out of what the model wrote.
 * Models sometimes wrap JSON in a code fence or a sentence, so look for the list itself.
 */
export function extractItems(text: string): unknown[] | null {
  const tryParse = (candidate: string): unknown[] | null => {
    try {
      const parsed: unknown = JSON.parse(candidate)
      if (Array.isArray(parsed)) return parsed
      if (typeof parsed === 'object' && parsed !== null && Array.isArray((parsed as { items?: unknown }).items)) {
        return (parsed as { items: unknown[] }).items
      }
    } catch {
      // not JSON; try the next candidate
    }
    return null
  }

  const whole = tryParse(text.trim())
  if (whole) return whole

  const objectStart = text.indexOf('{')
  const arrayStart = text.indexOf('[')
  if (objectStart !== -1 && (arrayStart === -1 || objectStart < arrayStart)) {
    const object = tryParse(text.slice(objectStart, text.lastIndexOf('}') + 1))
    if (object) return object
  }
  if (arrayStart !== -1) return tryParse(text.slice(arrayStart, text.lastIndexOf(']') + 1))
  return null
}

const reason = (error: unknown) => (error instanceof Error ? error.message : String(error))

/**
 * One read, start to finish: check the request, count it against the day's limits
 * (for this phone, this network address and everyone),
 * ask the reader, and check what comes back. The read is counted before the reader
 * is called, so a reader that fails cannot be retried for free.
 */
export async function handleRead(raw: unknown, deps: ReadDeps, address: string | null = null): Promise<ReadReply> {
  const request = parseRequest(raw)
  if (!request) return { status: 400, body: { error: 'bad-request' } }

  let allowed: Verdict
  try {
    allowed = await checkAndCount(deps.store, request.deviceId, deps.today(), address)
  } catch (error) {
    deps.log?.(`counter failed: ${reason(error)}`)
    return { status: 503, body: { error: 'counter' } }
  }
  if (allowed !== 'ok') return { status: 429, body: { reason: allowed } }

  try {
    const found = await deps.read({ text: request.text, images: request.images })
    return { status: 200, body: validateItems(found) }
  } catch (error) {
    deps.log?.(`reader failed: ${reason(error)}`)
    return { status: 502, body: { error: 'reader' } }
  }
}
