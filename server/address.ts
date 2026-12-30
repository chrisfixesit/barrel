import { createHash } from 'node:crypto'

/**
 * A short key for the visitor's network address, used only to count its reads for the day.
 * The value comes from the `cloudfront-viewer-address` header ("address:port"), which the
 * platform sets itself, so a visitor cannot choose it the way they can choose a phone id.
 * Only a hash is kept, never the address.
 */
export function addressKey(header: string | string[] | undefined): string | null {
  if (typeof header !== 'string') return null
  const value = header.trim()
  if (!value || value.length > 80) return null
  const port = value.lastIndexOf(':')
  const address = port > 0 ? value.slice(0, port) : value
  return `ip:${createHash('sha256').update(address).digest('hex').slice(0, 24)}`
}
