import { site } from '../facts.ts'

/** A page's address. The home is /docs, not /docs/index. */
export const docPath = (slug: string) =>
  slug === 'index' ? site.docsPath : `${site.docsPath}/${slug}`

/** A page's link preview card, drawn by vite/og.ts. */
export const ogPath = (slug: string) => `${site.docsPath}/og/${slug}.png`

/** True for the website's pages, which another Worker serves: the router can't open them. */
export const isWebsite = (href: string) => href === site.url || href.startsWith(`${site.url}/`)

const PATH = /^[^?#]*/u

/** True for a page of the docs, which Astro's router can open without a full load. */
export function inDocs(href: string) {
  const path = PATH.exec(href)?.[0] ?? ''
  return path === site.docsPath || path.startsWith(`${site.docsPath}/`)
}
