import { groups } from 'virtual:docs/markdown'
import { createMiddleware, createStart } from '@tanstack/react-start'
import { prefersMarkdown } from '#/lib/accept'
import { markdownAt, markdownHeaders } from '#/lib/agents'

const MD_SUFFIX = /\.md$/u
const TRAILING_SLASH = /(?<=.)\/$/u

/**
 * Serves a page as Markdown to an agent: at <page>.md, or at the page's own URL when the
 * request asks for text/markdown. TanStack Start would answer that one with a 406.
 */
const markdownForAgents = createMiddleware().server(async ({ next, pathname, request }) => {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return next()
  }
  const asFile = MD_SUFFIX.test(pathname)
  const markdown = markdownAt(groups, pathname.replace(MD_SUFFIX, '').replace(TRAILING_SLASH, ''))
  if (markdown === undefined) {
    return next()
  }
  if (asFile || prefersMarkdown(request.headers.get('accept'))) {
    return new Response(request.method === 'HEAD' ? null : markdown, {
      headers: { ...markdownHeaders, vary: 'Accept' },
    })
  }
  const result = await next()
  // A cache must not hand the HTML to an agent, or the Markdown to a browser.
  result.response.headers.append('vary', 'Accept')
  return result
})

export const startInstance = createStart(() => ({ requestMiddleware: [markdownForAgents] }))
