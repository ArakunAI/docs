import { groups } from 'virtual:docs/markdown'
import { notFound } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import type { TOCItemType } from 'fumadocs-core/toc'
import { DocsBody, DocsDescription, DocsPage, DocsTitle } from 'fumadocs-ui/layouts/notebook/page'
import type { ReactNode } from 'react'
import { Suspense, use } from 'react'
import { docPath } from '#/lib/paths'
import type { PageInfo } from '#/lib/seo'
import { docsClient, source } from '#/lib/source'
import { mdxComponents } from './mdx'
import { PageHelp } from './PageHelp'
import { Raccoon } from './Raccoon'

interface LoadedPage extends PageInfo {
  /** Its file in content/docs. */
  file: string
}

const findPage = createServerFn()
  .validator((slug: string) => slug)
  .handler(({ data: slug }): LoadedPage => {
    const page = source.getPage(slug.split('/').filter(Boolean))
    if (!page) {
      throw notFound()
    }
    const name = page.slugs.at(-1) ?? 'index'
    return {
      file: page.path,
      slug: name,
      title: page.data.title,
      description: page.data.description,
      group: groups.find(({ pages }) => pages.some((p) => p.slug === name))?.title ?? '',
    }
  })

/** For a route's loader. The slug of the docs home is empty. Throws a 404 for an unknown one. */
export async function loadPage(slug: string): Promise<LoadedPage> {
  const page = await findPage({ data: slug })
  await docsClient.getPage(page.file)?.preload()
  return page
}

interface DocPageProps {
  /** What comes after the page's own text. */
  children?: ReactNode
  page: LoadedPage
  /** The headings in `children`. */
  toc?: TOCItemType[]
}

export const DocPage = (props: DocPageProps) => (
  <Suspense>
    <Content {...props} />
  </Suspense>
)

function Content({
  children,
  page: { description, file, group, slug, title },
  toc: more = [],
}: DocPageProps) {
  const page = docsClient.getPage(file)
  if (!page) {
    throw new Error(`No compiled page for ${file}`)
  }
  const { toc } = use(page.load())
  const Body = page.body
  const isHome = slug === 'index'
  return (
    <DocsPage
      breadcrumb={{ enabled: false }}
      // The home is a page of links, so a list of its headings adds nothing.
      tableOfContent={{ enabled: !isHome }}
      toc={isHome ? [] : [...toc, ...more]}
    >
      {isHome ? <Raccoon /> : <p className="mono-label">{group}</p>}
      <DocsTitle>{title}</DocsTitle>
      {isHome ? null : <DocsDescription>{description}</DocsDescription>}
      <DocsBody>
        <Body components={mdxComponents} />
        {children}
      </DocsBody>
      <PageHelp path={docPath(slug)} />
    </DocsPage>
  )
}
