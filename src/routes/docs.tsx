import { createFileRoute, Outlet } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import { useFumadocsLoader } from 'fumadocs-core/source/client'
import { DocsLayout } from 'fumadocs-ui/layouts/notebook'
import type { LinkItemType } from 'fumadocs-ui/layouts/shared'
import { site } from '#/facts'
import { docPath } from '#/lib/paths'
import { source } from '#/lib/source'

const loadTree = createServerFn().handler(async () => ({
  pageTree: await source.serializePageTree(source.getPageTree()),
}))

export const Route = createFileRoute('/docs')({
  loader: () => loadTree(),
  // The sidebar is the same on every page, so one load is enough.
  staleTime: Number.POSITIVE_INFINITY,
  component: Docs,
})

/** `external: false` keeps a link to the website in the same tab. */
const websiteLink = (text: string, path: string): LinkItemType => ({
  text,
  url: `${site.url}${path}`,
  external: false,
})

const links: LinkItemType[] = [
  websiteLink('Features', '/features'),
  { text: 'Changelog', url: docPath('changelog') },
  websiteLink('Download', '/download'),
  websiteLink('Help', '/help'),
]

function Docs() {
  const { pageTree } = useFumadocsLoader(Route.useLoaderData())
  return (
    <DocsLayout
      githubUrl={site.githubUrl}
      links={links}
      nav={{
        mode: 'top',
        url: site.url,
        title: (
          <>
            <img alt="" height={28} src={`${site.docsPath}/app-icon.svg`} width={28} />
            {site.name}
          </>
        ),
      }}
      sidebar={{ collapsible: false }}
      tabs={false}
      tree={pageTree}
    >
      <Outlet />
    </DocsLayout>
  )
}
