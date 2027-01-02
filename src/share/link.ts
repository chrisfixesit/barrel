import { decodeLoad, encodeLoad } from './codec'
import type { LoadDoc } from '../packing/types'

const PREFIX = '#d='

function toBase64Url(text: string): string {
  let binary = ''
  for (const byte of new TextEncoder().encode(text)) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(data: string): string {
  const binary = atob(data.replace(/-/g, '+').replace(/_/g, '/'))
  return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(binary, (c) => c.charCodeAt(0)))
}

/**
 * The whole load, carried in the part of a link after the #. That part is
 * never sent to a server, so a shared list stays between the two phones.
 */
export function toShareHash(doc: LoadDoc): string {
  // Whether the sender had picked a barrel yet is about their page, not about the list.
  const { choosing: _own, ...list } = doc
  return PREFIX + toBase64Url(encodeLoad(list))
}

/** Read a load back out of a link. Anything missing or damaged gives null. */
export function fromShareHash(hash: string): LoadDoc | null {
  if (!hash.startsWith(PREFIX) || hash.length === PREFIX.length) return null
  try {
    return decodeLoad(fromBase64Url(hash.slice(PREFIX.length)))
  } catch {
    return null
  }
}

export type ShareEnv = {
  origin: string
  share?: (data: { title: string; text: string; url: string }) => Promise<void>
  copy?: (text: string) => Promise<void>
}

/** Share the load by the phone's share sheet, or copy its link. Never throws. */
export async function shareLoad(doc: LoadDoc, env: ShareEnv): Promise<'shared' | 'copied' | 'cancelled' | 'failed'> {
  const url = `${env.origin}/l${toShareHash(doc)}`
  if (env.share) {
    try {
      await env.share({ title: 'Will it fit?', text: "Here's what I'm packing.", url })
      return 'shared'
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return 'cancelled'
    }
  }
  if (env.copy) {
    try {
      await env.copy(url)
      return 'copied'
    } catch {
      return 'failed'
    }
  }
  return 'failed'
}
