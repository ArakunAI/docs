import type { APIRoute } from 'astro'
import { createFromSource } from 'fumadocs-core/search/server'
import { fill } from '#/facts'
import { source } from '#/lib/source'

export const prerender = false

// Indexed in the Worker's memory at the first search; no outside service.
const server = createFromSource(source, {
  async buildIndex(page) {
    // Fumadocs cuts the text for search from the page as written, so the facts are still
    // `{{version}}` in it.
    const { contents, headings } = await page.data.structuredData()
    return {
      id: page.url,
      url: page.url,
      title: page.data.title,
      description: page.data.description,
      structuredData: {
        headings: headings.map((heading) => ({ ...heading, content: fill(heading.content) })),
        contents: contents.map((text) => ({ ...text, content: fill(text.content) })),
      },
    }
  },
})

// Longer than any real search, and short enough to stay cheap.
const MAX_LENGTH = 200

// Without this, a GET is answered with the 404 page.
export const GET: APIRoute = () => new Response(null, { status: 405, headers: { allow: 'POST' } })

/**
 * The query is the body, never the address: the Worker's logs keep the address of a
 * request (cloudflare.config.ts), and what a reader types must not be kept.
 */
export const POST: APIRoute = async ({ request }) => {
  const query = (await request.text()).trim().slice(0, MAX_LENGTH)
  return Response.json(query ? await server.search(query) : [])
}
