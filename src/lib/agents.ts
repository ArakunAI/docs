import type { Group } from '../../vite/content.ts'
import { site } from '../facts.ts'
import { docPath } from './paths.ts'

/**
 * The files machines read: llms.txt, llms-full.txt and the sitemap. Our support system
 * parses the first two, so their format must not change.
 */

export const markdownHeaders = {
  'content-type': 'text/markdown; charset=utf-8',
  'cache-control': 'public, max-age=3600',
}

const pagesOf = (groups: Group[]) => groups.flatMap((group) => group.pages)

/** The Markdown for /docs/<slug> or /docs, or undefined when there is no such page. */
export function markdownAt(groups: Group[], path: string): string | undefined {
  return pagesOf(groups).find((page) => docPath(page.slug) === path)?.markdown
}

/** The index of the docs for AI tools (llmstxt.org). Each page links to its Markdown. */
export function llmsTxt(groups: Group[]): string {
  const home = pagesOf(groups).find((page) => page.slug === 'index')
  const sections = groups.map(
    ({ title, pages }) =>
      `## ${title}\n\n${pages
        .map(
          (page) => `- [${page.title}](${site.url}${docPath(page.slug)}.md): ${page.description}`
        )
        .join('\n')}`
  )
  return `# ${site.name} docs

> ${home?.description}

Every page is also one Markdown file: add .md to its URL. All of them in one file: ${site.docsUrl}/llms-full.txt

${sections.join('\n\n')}
`
}

/** Every page in one file, in the sidebar's order. */
export const llmsFullTxt = (groups: Group[]) =>
  pagesOf(groups)
    .map((page) => page.markdown)
    .join('\n---\n\n')

export const sitemap = (groups: Group[]) => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pagesOf(groups)
  .map((page) => `  <url><loc>${site.url}${docPath(page.slug)}</loc></url>`)
  .join('\n')}
</urlset>
`
