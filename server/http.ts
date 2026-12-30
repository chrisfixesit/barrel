import type { IncomingMessage, ServerResponse } from 'node:http'
import { bedrockReader } from './model.ts'
import { handleRead } from './read.ts'
import type { CapStore } from './cap.ts'
import type { ReadDeps, Reader } from './read.ts'
import { databaseStore } from './store.ts'

/** Four shrunken screenshots in base64, plus room for the words and the wrapper. */
const MAX_BODY_BYTES = 2_600_000

let store: CapStore | undefined
let reader: Reader | undefined
/**
 * The database and the model are connected on the first read that needs them, so a
 * request that is out of shape is refused without touching either, and a missing
 * setting shows up in the log as the reason a read failed.
 */
const deps: ReadDeps = {
  store: {
    get: (day, device) => (store ??= databaseStore()).get(day, device),
    total: (day) => (store ??= databaseStore()).total(day),
    add: (day, device) => (store ??= databaseStore()).add(day, device),
  },
  read: (input) => (reader ??= bedrockReader())(input),
  today: () => new Date().toISOString().slice(0, 10),
  log: (message) => console.error(message),
}

function send(response: ServerResponse, status: number, body: unknown) {
  response.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
  response.end(JSON.stringify(body))
}

/** Read the request body, giving up as soon as it is larger than a read can be. */
function readBody(request: IncomingMessage): Promise<string | null> {
  return new Promise((resolve) => {
    const chunks: Buffer[] = []
    let size = 0
    request.on('data', (chunk: Buffer) => {
      size += chunk.length
      if (size > MAX_BODY_BYTES) {
        resolve(null)
        request.destroy()
        return
      }
      chunks.push(chunk)
    })
    request.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    request.on('error', () => resolve(null))
  })
}

/** Answer one request under /api. Used by the deployed server and by the dev server. */
export async function handleRequest(request: IncomingMessage, response: ServerResponse): Promise<void> {
  const path = (request.url ?? '').split('?')[0]
  if (path !== '/api/read') return send(response, 404, { error: 'not-found' })
  if (request.method !== 'POST') return send(response, 405, { error: 'method' })

  const text = await readBody(request)
  if (text === null) return send(response, 413, { error: 'too-large' })

  let body: unknown
  try {
    body = JSON.parse(text)
  } catch {
    return send(response, 400, { error: 'bad-request' })
  }

  const reply = await handleRead(body, deps)
  send(response, reply.status, reply.body)
}
