import { describe, expect, it } from 'vitest'
import { addressKey } from './address'

describe('addressKey', () => {
  it('gives the same short key for one address whatever the port', () => {
    const key = addressKey('198.51.100.20:16580')
    expect(key).toMatch(/^ip:[0-9a-f]{24}$/)
    expect(addressKey('198.51.100.20:443')).toBe(key)
  })

  it('gives different keys for different IPv4 addresses', () => {
    expect(addressKey('198.51.100.20:1')).not.toBe(addressKey('198.51.100.21:1'))
  })

  it('counts every IPv6 address in one /64 block as the same visitor', () => {
    const key = addressKey('2001:db8:aa:bb::1:16580')
    expect(key).toMatch(/^ip:[0-9a-f]{24}$/)
    expect(addressKey('2001:db8:aa:bb:1234:5678:9abc:def0:443')).toBe(key)
    expect(addressKey('2001:0db8:00aa:00bb:ffff:ffff:ffff:ffff:9')).toBe(key)
  })

  it('tells different /64 blocks apart', () => {
    expect(addressKey('2001:db8:aa:bb::1:443')).not.toBe(addressKey('2001:db8:aa:bc::1:443'))
  })

  it('reads an IPv6 address written in brackets', () => {
    expect(addressKey('[2001:db8:aa:bb::7]:443')).toBe(addressKey('2001:db8:aa:bb::1:443'))
  })

  it('treats an IPv4 address wrapped in IPv6 as that IPv4 address', () => {
    expect(addressKey('::ffff:198.51.100.20:443')).toBe(addressKey('198.51.100.20:443'))
    expect(addressKey('::ffff:c633:6414:443')).toBe(addressKey('198.51.100.20:443'))
  })

  it('reads an address that arrives without a port', () => {
    expect(addressKey('2001:db8:aa:bb::9')).toBe(addressKey('2001:db8:aa:bb::1:443'))
    expect(addressKey('198.51.100.20')).toBe(addressKey('198.51.100.20:443'))
  })

  it('never carries the address itself', () => {
    expect(addressKey('198.51.100.20:16580')).not.toContain('198')
  })

  it('still gives a key for a value it cannot read as an address', () => {
    expect(addressKey('something-odd')).toMatch(/^ip:[0-9a-f]{24}$/)
  })

  it.each([undefined, '', '   ', 'x'.repeat(200), ['198.51.100.20:1', '198.51.100.21:1']])('gives nothing for %j', (value) => {
    expect(addressKey(value)).toBeNull()
  })
})
