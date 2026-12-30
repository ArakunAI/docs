import { navigate } from 'astro:transitions/client'
import type { SerializedPageTree } from 'fumadocs-core/source/client'
import { useFumadocsLoader } from 'fumadocs-core/source/client'
import type { TOCItemType } from 'fumadocs-core/toc'
import { buttonVariants } from 'fumadocs-ui/components/ui/button'
import { DocsLayout } from 'fumadocs-ui/layouts/notebook'
import { DocsDescription, DocsPage, DocsTitle } from 'fumadocs-ui/layouts/notebook/page'
import type { LinkItemType } from 'fumadocs-ui/layouts/shared'
import { RootProvider } from 'fumadocs-ui/provider/astro'
import type { ComponentProps, ReactNode } from 'react'
import { lazy, useEffect } from 'react'
import { site } from '#/facts'
import { startAnalytics } from '#/lib/analytics'
import { docPath, inDocs } from '#/lib/paths'
import type { PageInfo } from '#/lib/seo'
import { NotFoundText } from './NotFound'
import { PageHelp } from './PageHelp'

// Its own file, loaded after the page: most visits never search.
const SearchDialog = lazy(async () => ({
  default: (await import('#/components/SearchDialog')).SearchDialog,
}))

/**
 * The link Fumadocs draws everything with. Astro's router opens a docs page without a full
 * load. The website is on the same domain but in another Worker, so its pages load the
 * plain way: the router would fetch one, find it is not ours, and load it again.
 */
function DocsLink({
  href = '',
  prefetch: _,
  ...props
}: ComponentProps<'a'> & { prefetch?: boolean }) {
  return inDocs(href) ? (
    <a href={href} {...props} />
  ) : (
    <a data-astro-prefetch="false" data-astro-reload href={href} {...props} />
  )
}

/** `external: false` keeps a link to the website in the same tab. */
const websiteLink = (text: string, path: string): LinkItemType => ({
  text,
  url: `${site.url}${path}`,
  external: false,
})

const links: LinkItemType[] = [
  websiteLink('Features', '/features'),
  { text: 'Changelog', url: docPath('changelog') },
  websiteLink('Help', '/help'),
  // A button in the header, like on the website, and a plain link in the phone's menu.
  { ...websiteLink('Download', '/download'), on: 'menu' },
  {
    type: 'custom',
    on: 'nav',
    children: (
      <a
        className={buttonVariants({ variant: 'outline', className: 'px-3' })}
        href={`${site.url}/download`}
      >
        Download
      </a>
    ),
  },
]

export interface DocsProps {
  /** The page's own text, drawn by Astro. */
  children?: ReactNode
  /** Left out for the 404. */
  page?: PageInfo
  /** The page's address, without .html: the sidebar lights the page it names. */
  pathname: string
  toc?: TOCItemType[]
  tree: SerializedPageTree
}

/**
 * Everything around a page's text: the header, the sidebar, the title and "On this page".
 * One React island that stays in place from page to page (`transition:persist`).
 */
export function Docs({ children, page, pathname, toc = [], tree }: DocsProps) {
  const data = useFumadocsLoader({ tree })
  useEffect(startAnalytics, [])
  // A tab left open across a deploy asks for page chunks the new build no longer has. A
  // reload gets the new build.
  useEffect(() => {
    const reload = () => location.reload()
    addEventListener('vite:preloadError', reload)
    return () => removeEventListener('vite:preloadError', reload)
  }, [])
  const isHome = page?.slug === 'index'
  return (
    <RootProvider
      components={{ Link: DocsLink }}
      navigate={navigate}
      pathname={pathname}
      search={{ SearchDialog }}
      // The website keeps the visitor's theme in localStorage under next-themes' own
      // key, `theme`, with the same values, so the choice carries over.
      theme={{ hotKey: false }}
    >
      <DocsLayout
        githubUrl={site.githubUrl}
        links={links}
        nav={{
          mode: 'top',
          url: site.url,
          children: (
            <a className="nav-docs" href={site.docsPath}>
              Docs
            </a>
          ),
          title: (
            <>
              <img alt="" height={28} src={`${site.docsPath}/app-icon.svg`} width={28} />
              {site.name}
            </>
          ),
        }}
        sidebar={{ collapsible: false }}
        tabs={false}
        tree={data.tree}
      >
        {page ? (
          <DocsPage
            breadcrumb={{ enabled: false }}
            className={isHome ? 'home' : undefined}
            // The home is a page of links, so a list of its headings adds nothing.
            footer={{ className: 'page-nav' }}
            full={isHome}
            tableOfContent={{ enabled: !isHome }}
            toc={isHome ? [] : toc}
          >
            {isHome ? null : <p className="mono-label">{page.group}</p>}
            <DocsTitle className="page-title">{page.title}</DocsTitle>
            {isHome ? null : (
              <DocsDescription className="page-lead">{page.description}</DocsDescription>
            )}
            <div className="flex-1">{children}</div>
            <PageHelp path={docPath(page.slug)} />
          </DocsPage>
        ) : (
          <DocsPage breadcrumb={{ enabled: false }} footer={{ enabled: false }}>
            <NotFoundText />
          </DocsPage>
        )}
      </DocsLayout>
    </RootProvider>
  )
}
