import { describe, expect, it } from 'vitest'
import { fromShareHash, shareLoad, toShareHash } from './link'
import { EXAMPLE } from '../state/example'

describe('share links', () => {
  it('carries a whole load in the link and reads it back', () => {
    const hash = toShareHash(EXAMPLE)
    expect(hash.startsWith('#d=')).toBe(true)
    expect(fromShareHash(hash)).toEqual(EXAMPLE)
  })

  it('keeps accented and non-Latin names intact', () => {
    const doc = { ...EXAMPLE, rigid: [{ ...EXAMPLE.rigid[0], name: 'Café Bustelo, 米 10 lb' }] }
    expect(fromShareHash(toShareHash(doc))).toEqual(doc)
  })

  it('leaves out that the sender had not picked a barrel yet, so a copy does not ask again', () => {
    expect(fromShareHash(toShareHash({ ...EXAMPLE, choosing: true }))).toEqual(EXAMPLE)
  })

  it('uses only characters that are safe in a link', () => {
    expect(toShareHash(EXAMPLE)).toMatch(/^#d=[A-Za-z0-9_-]+$/)
  })

  it('returns null for a missing, empty or damaged link', () => {
    expect(fromShareHash('')).toBeNull()
    expect(fromShareHash('#d=')).toBeNull()
    expect(fromShareHash('#other=1')).toBeNull()
    expect(fromShareHash('#d=!!!not-base64!!!')).toBeNull()
    expect(fromShareHash(toShareHash(EXAMPLE).slice(0, 40))).toBeNull()
  })

  it('returns null when the link holds something that is not a load', () => {
    const hash = '#d=' + btoa(JSON.stringify({ v: 1, hello: 'world' })).replace(/=+$/, '')
    expect(fromShareHash(hash)).toBeNull()
  })
})

describe('shareLoad', () => {
  const origin = 'https://barrel.example'

  it('opens the phone share sheet when there is one', async () => {
    const shared: { url?: string }[] = []
    const outcome = await shareLoad(EXAMPLE, { origin, share: async (data) => void shared.push(data) })
    expect(outcome).toBe('shared')
    expect(shared[0].url).toBe(`${origin}/l${toShareHash(EXAMPLE)}`)
  })

  it('copies the link when there is no share sheet', async () => {
    let copied = ''
    const outcome = await shareLoad(EXAMPLE, { origin, copy: async (text) => void (copied = text) })
    expect(outcome).toBe('copied')
    expect(copied).toBe(`${origin}/l${toShareHash(EXAMPLE)}`)
  })

  it('falls back to copying when the share sheet fails', async () => {
    let copied = ''
    const outcome = await shareLoad(EXAMPLE, {
      origin,
      share: async () => { throw new Error('not allowed') },
      copy: async (text) => void (copied = text),
    })
    expect(outcome).toBe('copied')
    expect(copied).toContain('/l#d=')
  })

  it('treats a share the person cancelled as done, not as a failure', async () => {
    const cancelled = Object.assign(new Error('cancelled'), { name: 'AbortError' })
    expect(await shareLoad(EXAMPLE, { origin, share: async () => { throw cancelled }, copy: async () => {} })).toBe('cancelled')
  })

  it('says it failed when nothing works', async () => {
    expect(await shareLoad(EXAMPLE, { origin })).toBe('failed')
    expect(await shareLoad(EXAMPLE, { origin, copy: async () => { throw new Error('blocked') } })).toBe('failed')
  })
})
