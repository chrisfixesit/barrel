import { createServer } from 'node:http'
import { handleRequest } from './http.ts'

// The deployed server: Amplify sends every request under /api here.
const port = Number(process.env.PORT ?? 8787)
const host = process.env.HOST ?? '127.0.0.1'
createServer((request, response) => void handleRequest(request, response)).listen(port, host, () => {
  console.log(`Will it fit? reader listening on http://${host}:${port}`)
})
