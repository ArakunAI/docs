import { groups } from 'virtual:docs/markdown'
import { handle } from '@astrojs/cloudflare/handler'
import { changelogMarkdown } from '#/changelog/changelog'
import { prefersMarkdown } from '#/lib/accept'
import { markdownAt, markdownHeaders } from '#/lib/agents'
import { docPath } from '#/lib/paths'

const MD_SUFFIX = /\.md$/u
const TRAILING_SLASH = /(?<=.)\/$/u

/** The changelog changes with every release, not with a deploy, so it is kept for less long. */
async function changelogResponse(page: string) {
  const { listReleases } = await import('#/changelog/releases')
  return {
    body: changelogMarkdown(page, await listReleases()),
    headers: { ...markdownHeaders, 'cache-control': 'public, max-age=300' },
  }
}

/**
 * A page as Markdown for an agent: at <page>.md, or at the page's own URL when the request
 * asks for text/markdown. Undefined for every other request.
 */
async function markdownFor(request: Request, pathname: string): Promise<Response | undefined> {
  const asFile = MD_SUFFIX.test(pathname)
  const path = pathname.replace(MD_SUFFIX, '').replace(TRAILING_SLASH, '')
  const markdown = markdownAt(groups, path)
  if (markdown === undefined || !(asFile || prefersMarkdown(request.headers.get('accept')))) {
    return
  }
  const { body, headers } =
    path === docPath('changelog')
      ? await changelogResponse(markdown)
      : { body: markdown, headers: markdownHeaders }
  return new Response(request.method === 'HEAD' ? null : body, {
    headers: { ...headers, vary: 'Accept' },
  })
}

/**
 * The Worker. The pages are files the build made, and Cloudflare would serve them without
 * asking, so cloudflare.config.ts sends the requests for pages here first. Astro's own
 * handler then serves the file, or draws what is drawn on request.
 */
export default {
  async fetch(request, env, context) {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return handle(request, env, context)
    }
    const { pathname } = new URL(request.url)
    const markdown = await markdownFor(request, pathname)
    if (markdown) {
      return markdown
    }
    const response = await handle(request, env, context)
    if (markdownAt(groups, pathname.replace(TRAILING_SLASH, '')) === undefined) {
      return response
    }
    // A cache must not hand the HTML to an agent, or the Markdown to a browser.
    const headers = new Headers(response.headers)
    headers.append('vary', 'Accept')
    return new Response(response.body, { status: response.status, headers })
  },
} satisfies ExportedHandler<Env>
