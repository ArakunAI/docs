import { groups } from 'virtual:docs/markdown'
import { createMiddleware, createStart } from '@tanstack/react-start'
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
 * Serves a page as Markdown to an agent: at <page>.md, or at the page's own URL when the
 * request asks for text/markdown. TanStack Start would answer that one with a 406.
 */
const markdownForAgents = createMiddleware().server(async ({ next, pathname, request }) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return next()
  }
  const asFile = MD_SUFFIX.test(pathname)
  const path = pathname.replace(MD_SUFFIX, '').replace(TRAILING_SLASH, '')
  const markdown = markdownAt(groups, path)
  if (markdown === undefined) {
    return next()
  }
  if (asFile || prefersMarkdown(request.headers.get('accept'))) {
    const { body, headers } =
      path === docPath('changelog')
        ? await changelogResponse(markdown)
        : { body: markdown, headers: markdownHeaders }
    return new Response(request.method === 'HEAD' ? null : body, {
      headers: { ...headers, vary: 'Accept' },
    })
  }
  const result = await next()
  // A cache must not hand the HTML to an agent, or the Markdown to a browser.
  result.response.headers.append('vary', 'Accept')
  return result
})

export const startInstance = createStart(() => ({ requestMiddleware: [markdownForAgents] }))
