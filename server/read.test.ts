import { describe, expect, it } from 'vitest'
import { DEVICE_CAP } from './cap'
import type { CapStore } from './cap'
import { extractItems, handleRead } from './read'
import type { Reader } from './read'

function memoryStore(): CapStore & { counts: Map<string, number> } {
  const counts = new Map<string, number>()
  const key = (day: string, device: string) => `${day}|${device}`
  return {
    counts,
    async get(day, device) { return counts.get(key(day, device)) ?? 0 },
    async total(day) {
      let sum = 0
      for (const [k, n] of counts) if (k.startsWith(`${day}|`)) sum += n
      return sum
    },
    async add(day, device) { counts.set(key(day, device), (counts.get(key(day, device)) ?? 0) + 1) },
  }
}

const DAY = '2027-01-05'
const DEVICE = 'a1b2c3d4-0000-4000-8000-000000000001'
const RICE = { name: 'Rice 10 lb', qty: 4, soft: false, w: 400, d: 250, h: 80, weight: 4536, source: 'guess' }

function setup(read: Reader = async () => [RICE]) {
  const store = memoryStore()
  const calls: Parameters<Reader>[0][] = []
  const deps = {
    store,
    today: () => DAY,
    read: async (input: Parameters<Reader>[0]) => {
      calls.push(input)
      return read(input)
    },
  }
  return { store, calls, deps }
}

describe('handleRead', () => {
  it('reads plain words and returns checked items', async () => {
    const { deps, calls } = setup()
    const reply = await handleRead({ text: ' 4 bags of rice 10 lb ', images: [], deviceId: DEVICE }, deps)
    expect(reply.status).toBe(200)
    expect(reply.body).toEqual({ items: [RICE], notes: [] })
    expect(calls).toEqual([{ text: '4 bags of rice 10 lb', images: [] }])
  })

  it('passes screenshots through to the reader', async () => {
    const { deps, calls } = setup()
    const reply = await handleRead({ images: ['aGVsbG8=', 'd29ybGQ='], deviceId: DEVICE }, deps)
    expect(reply.status).toBe(200)
    expect(calls[0].images).toEqual(['aGVsbG8=', 'd29ybGQ='])
  })

  it('drops anything the reader returns that fails the checks', async () => {
    const { deps } = setup(async () => [RICE, { name: 'Mystery', qty: 1, soft: false }])
    const reply = await handleRead({ text: 'rice and a mystery', deviceId: DEVICE }, deps)
    expect(reply.body).toEqual({ items: [RICE], notes: [`Couldn't read the size of "Mystery".`] })
  })

  it.each([
    ['nothing to read', { images: [], deviceId: DEVICE }],
    ['blank words', { text: '   ', deviceId: DEVICE }],
    ['no device id', { text: 'rice' }],
    ['a device id with odd characters', { text: 'rice', deviceId: 'drop table; --' }],
    ['more than four screenshots', { images: ['a', 'b', 'c', 'd', 'e'].map(() => 'aGVsbG8='), deviceId: DEVICE }],
    ['a screenshot that is not base64', { images: ['<script>'], deviceId: DEVICE }],
    ['a screenshot that is too big', { images: ['A'.repeat(600_001)], deviceId: DEVICE }],
    ['words that run too long', { text: 'x'.repeat(2001), deviceId: DEVICE }],
    ['a body that is not an object', 'rice'],
  ])('refuses %s without counting or calling the reader', async (_label, body) => {
    const { deps, calls, store } = setup()
    const reply = await handleRead(body, deps)
    expect(reply.status).toBe(400)
    expect(calls).toHaveLength(0)
    expect(store.counts.size).toBe(0)
  })

  it('refuses the read after the phone has used its day, without calling the reader', async () => {
    const { deps, calls, store } = setup()
    for (let n = 0; n < DEVICE_CAP; n++) await store.add(DAY, DEVICE)
    const reply = await handleRead({ text: 'rice', deviceId: DEVICE }, deps)
    expect(reply).toEqual({ status: 429, body: { reason: 'device-cap' } })
    expect(calls).toHaveLength(0)
  })

  it('counts a read before the reader is called', async () => {
    const { deps, store } = setup()
    await handleRead({ text: 'rice', deviceId: DEVICE }, deps)
    expect(await store.get(DAY, DEVICE)).toBe(1)
  })

  it('answers 502 when the reader fails', async () => {
    const { deps } = setup(async () => { throw new Error('model down') })
    const reply = await handleRead({ text: 'rice', deviceId: DEVICE }, deps)
    expect(reply).toEqual({ status: 502, body: { error: 'reader' } })
  })

  it('answers 503 when the counter cannot be reached, without calling the reader', async () => {
    const { deps, calls } = setup()
    deps.store.total = async () => { throw new Error('database down') }
    const reply = await handleRead({ text: 'rice', deviceId: DEVICE }, deps)
    expect(reply).toEqual({ status: 503, body: { error: 'counter' } })
    expect(calls).toHaveLength(0)
  })
})

describe('extractItems', () => {
  it('reads a bare JSON array', () => {
    expect(extractItems('[{"name":"Rice","qty":1}]')).toEqual([{ name: 'Rice', qty: 1 }])
  })

  it('reads an array wrapped in a code fence and chatter', () => {
    expect(extractItems('Here you go:\n```json\n[{"name":"Rice [10 lb]","qty":2}]\n```\nAnything else?')).toEqual([{ name: 'Rice [10 lb]', qty: 2 }])
  })

  it('reads an object that carries the array under "items"', () => {
    expect(extractItems('{"items":[{"name":"Rice","qty":1}]}')).toEqual([{ name: 'Rice', qty: 1 }])
  })

  it('gives nothing back for text with no JSON in it', () => {
    expect(extractItems('I could not find any items.')).toBeNull()
    expect(extractItems('[not json')).toBeNull()
  })
})
