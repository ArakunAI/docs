import { createFileRoute } from '@tanstack/react-router'
import { createFromSource } from 'fumadocs-core/search/server'
import { source } from '#/lib/source'

// Indexed in the Worker's memory at the first search; no outside service.
const server = createFromSource(source)

// Longer than any real search, and short enough to stay cheap.
const MAX_LENGTH = 200

/**
 * The query is the body, never the address: the Worker's logs keep the address of a
 * request (cloudflare.config.ts), and what a reader types must not be kept.
 */
export const Route = createFileRoute('/docs/api/search')({
  server: {
    handlers: {
      // Without this, the router answers with an empty page and status 200.
      GET: () => new Response(null, { status: 405, headers: { allow: 'POST' } }),
      POST: async ({ request }) => {
        const query = (await request.text()).trim().slice(0, MAX_LENGTH)
        return Response.json(query ? await server.search(query) : [])
      },
    },
  },
})
