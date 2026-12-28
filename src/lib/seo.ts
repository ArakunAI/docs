import { site } from '../facts.ts'
import { docPath, ogPath } from './paths.ts'

// Search results cut a title at about 60 characters, so a long one gets the short suffix.
const MAX_TITLE = 60

export interface PageInfo {
  description: string
  group: string
  slug: string
  title: string
}

export function tabTitle({ group, slug, title }: PageInfo): string {
  if (slug === 'index') {
    return 'Arakun documentation: run coding agents side by side'
  }
  // An agent's page is named after the agent alone; the tab says what it is about.
  const topic = group === 'Agents' ? `Use ${title} in Arakun` : title
  const long = `${topic} · Arakun documentation`
  return long.length > MAX_TITLE ? `${topic} · Arakun docs` : long
}

const breadcrumbs = ({ slug, title }: PageInfo) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { name: site.name, path: '/' },
    { name: 'Docs', path: site.docsPath },
    ...(slug === 'index' ? [] : [{ name: title, path: docPath(slug) }]),
  ].map((step, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: step.name,
    item: `${site.url}${step.path}`,
  })),
})

/** What a page puts in its head: title, description, preview card, canonical URL, breadcrumbs. */
export function pageHead(page: PageInfo) {
  const { description, slug, title } = page
  const url = `${site.url}${docPath(slug)}`
  const image = `${site.url}${ogPath(slug)}`
  return {
    meta: [
      { title: tabTitle(page) },
      { name: 'description', content: description },
      { name: 'robots', content: 'max-image-preview:large' },
      { property: 'og:type', content: slug === 'index' ? 'website' : 'article' },
      { property: 'og:title', content: title },
      { property: 'og:description', content: description },
      { property: 'og:url', content: url },
      { property: 'og:image', content: image },
      { property: 'og:image:alt', content: `${title}: ${description}` },
      { name: 'twitter:title', content: title },
      { name: 'twitter:description', content: description },
      { name: 'twitter:image', content: image },
    ],
    links: [{ rel: 'canonical', href: url }],
    scripts: [
      {
        type: 'application/ld+json',
        // \u003c keeps a "</script>" in a title from closing the tag early.
        children: JSON.stringify(breadcrumbs(page)).replaceAll('<', '\\u003c'),
      },
    ],
  }
}
