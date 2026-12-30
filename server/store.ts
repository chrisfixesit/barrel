import { createClient } from '@aws-amplifygen3/backend-client-js'
import { fromNodeProviderChain } from '@aws-sdk/credential-providers'
import type { CapStore } from './cap.ts'

/** The row that holds everyone's reads for a day. No phone can have this id. */
const EVERYONE = '*'

/**
 * Read counts kept in the app's Postgres database, reached as the server only.
 * The table has no grants for visitors, so a browser holding the public key cannot read or change it.
 */
export function databaseStore(): CapStore {
  const url = process.env.AMPLIFY_BACKEND_URL
  if (!url) throw new Error('AMPLIFY_BACKEND_URL is not set.')
  const backend = createClient(url, { awsCredentialsProvider: fromNodeProviderChain() })

  async function count(day: string, device: string): Promise<number> {
    const { data, error } = await backend.from('read_counts').select('reads').eq('day', day).eq('device', device).maybeSingle()
    if (error) throw new Error(`read_counts: ${error.message}`)
    return (data as { reads: number } | null)?.reads ?? 0
  }

  return {
    get: (day, device) => count(day, device),
    total: (day) => count(day, EVERYONE),
    async add(day, device) {
      const { error } = await backend.rpc('add_read', { p_day: day, p_device: device })
      if (error) throw new Error(`add_read: ${error.message}`)
    },
  }
}
