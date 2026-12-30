import type { ReadItem } from '../../server/validate'
import { newId } from './lines'

export type ReadReply = { items: ReadItem[]; notes: string[] } | { error: 'device-cap' | 'daily-cap' | 'offline' }

const MAX_IMAGES = 4
const MAX_SIDE = 1600
const MAX_BYTES = 400_000
const DEVICE_KEY = 'barrel.device'

/** A random id kept on this phone, used only to count its reads for the day. */
function deviceId(): string {
  try {
    const saved = localStorage.getItem(DEVICE_KEY)
    if (saved) return saved
    const fresh = newId()
    localStorage.setItem(DEVICE_KEY, fresh)
    return fresh
  } catch {
    return newId()
  }
}

/** Shrink a screenshot on the phone before it is sent, so only a small copy leaves it. */
async function shrink(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  for (const quality of [0.7, 0.5, 0.3]) {
    const data = canvas.toDataURL('image/jpeg', quality).split(',')[1]
    if (data.length * 0.75 <= MAX_BYTES || quality === 0.3) return data
  }
  throw new Error('unreachable')
}

/** Ask the reader to turn screenshots or plain words into items. Never throws. */
export async function readItems(input: { text?: string; files?: File[] }): Promise<ReadReply> {
  try {
    const images = await Promise.all((input.files ?? []).slice(0, MAX_IMAGES).map(shrink))
    const response = await fetch('/api/read', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text: input.text, images, deviceId: deviceId() }),
    })
    if (response.status === 429) {
      const body = await response.json().catch(() => ({}))
      return { error: body.reason === 'device-cap' ? 'device-cap' : 'daily-cap' }
    }
    if (!response.ok) return { error: 'offline' }
    const body = await response.json()
    return { items: Array.isArray(body.items) ? body.items : [], notes: Array.isArray(body.notes) ? body.notes : [] }
  } catch {
    return { error: 'offline' }
  }
}
