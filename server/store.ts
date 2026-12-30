import { createClient } from '@aws-amplifygen3/backend-client-js'
import { fromNodeProviderChain } from '@aws-sdk/credential-providers'
import type { CapStore, Verdict } from './cap.ts'

/**
 * Read counts kept in the app's Postgres database, reached as the server only.
 * The table has no grants for visitors, so a browser holding the public key cannot read or change it.
 * One database function checks the limits and counts the read under a lock.
 */
export function databaseStore(): CapStore {
  const url = process.env.AMPLIFY_BACKEND_URL
  if (!url) throw new Error('AMPLIFY_BACKEND_URL is not set.')
  const backend = createClient(url, { awsCredentialsProvider: fromNodeProviderChain() })

  return {
    async take(day, device, address, caps) {
      const { data, error } = await backend.rpc('take_read', {
        p_day: day,
        p_device: device,
        p_address: address,
        p_device_cap: caps.device,
        p_address_cap: caps.address,
        p_daily_cap: caps.daily,
      })
      if (error) throw new Error(`take_read: ${error.message}`)
      if (data !== 'ok' && data !== 'device-cap' && data !== 'daily-cap') throw new Error('take_read: unexpected answer')
      return data as Verdict
    },
  }
}
