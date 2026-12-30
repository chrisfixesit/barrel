/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import type { Plugin } from 'vite'

/**
 * While developing, answer /api in the dev server itself with the same handler
 * the deployed server uses. `aws amplifygen3 local run` starts this dev server with
 * the local backend's address in its environment, so the handler finds the database.
 */
function api(): Plugin {
  return {
    name: 'barrel-api',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(async (request, response, next) => {
        if (!request.url?.startsWith('/api/')) return next()
        try {
          const { handleRequest } = await server.ssrLoadModule('/server/http.ts')
          await handleRequest(request, response)
        } catch (error) {
          next(error)
        }
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), api()],
  test: {
    environment: 'node',
    setupFiles: ['src/test-setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'server/**/*.test.ts'],
  },
})
