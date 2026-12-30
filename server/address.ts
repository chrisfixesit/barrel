import { createHash } from 'node:crypto'
import { isIP, isIPv4, isIPv6 } from 'node:net'

/** The eight 16-bit groups of an IPv6 address, or null when it is not one. */
function groups(address: string): number[] | null {
  if (!isIPv6(address)) return null
  let text = address.split('%')[0]

  // A tail written as IPv4 (::ffff:198.51.100.20) becomes its two groups.
  const lastColon = text.lastIndexOf(':')
  const tail = text.slice(lastColon + 1)
  if (tail.includes('.')) {
    const [a, b, c, d] = tail.split('.').map(Number)
    text = `${text.slice(0, lastColon + 1)}${((a << 8) | b).toString(16)}:${((c << 8) | d).toString(16)}`
  }

  const [head, rest] = text.split('::')
  const left = head ? head.split(':') : []
  const right = rest ? rest.split(':') : []
  const filled = rest === undefined ? left : [...left, ...Array(8 - left.length - right.length).fill('0'), ...right]
  return filled.length === 8 ? filled.map((group) => parseInt(group, 16)) : null
}

/**
 * Who a visitor counts as for the day's limit. One IPv4 address is one visitor.
 * An IPv6 visitor is usually handed a whole /64 block and can pick any address in
 * it, so the block is the visitor. An IPv4 address wrapped in IPv6 is that IPv4 address.
 */
function visitor(address: string): string {
  if (isIPv4(address)) return address
  const parts = groups(address)
  if (!parts) return address
  const wrapped = parts.slice(0, 5).every((part) => part === 0) && parts[5] === 0xffff
  if (wrapped) return `${parts[6] >> 8}.${parts[6] & 255}.${parts[7] >> 8}.${parts[7] & 255}`
  return `${parts.slice(0, 4).map((part) => part.toString(16)).join(':')}::/64`
}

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
  const bare = (text: string) => text.replace(/^\[|\]$/g, '')
  const port = value.lastIndexOf(':')
  const withoutPort = bare(port > 0 ? value.slice(0, port) : value)
  // The header always carries a port; if a value ever arrives without one, read it whole.
  const address = isIP(withoutPort) || !isIP(bare(value)) ? withoutPort : bare(value)
  return `ip:${createHash('sha256').update(visitor(address)).digest('hex').slice(0, 24)}`
}
