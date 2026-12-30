import { describe, expect, it } from 'vitest'
import { addressKey } from './address'

describe('addressKey', () => {
  it('gives the same short key for one address whatever the port', () => {
    const key = addressKey('198.51.100.20:16580')
    expect(key).toMatch(/^ip:[0-9a-f]{24}$/)
    expect(addressKey('198.51.100.20:443')).toBe(key)
  })

  it('gives different keys for different addresses', () => {
    expect(addressKey('198.51.100.20:1')).not.toBe(addressKey('198.51.100.21:1'))
  })

  it('reads an IPv6 address with its port', () => {
    const key = addressKey('2001:db8::1:16580')
    expect(key).toMatch(/^ip:[0-9a-f]{24}$/)
    expect(addressKey('2001:db8::1:443')).toBe(key)
    expect(addressKey('2001:db8::2:443')).not.toBe(key)
  })

  it('never carries the address itself', () => {
    expect(addressKey('198.51.100.20:16580')).not.toContain('198')
  })

  it.each([undefined, '', '   ', 'x'.repeat(200), ['198.51.100.20:1', '198.51.100.21:1']])('gives nothing for %j', (value) => {
    expect(addressKey(value)).toBeNull()
  })
})
