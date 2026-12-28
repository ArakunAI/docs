import { createFileRoute } from '@tanstack/react-router'
import { createServerFn } from '@tanstack/react-start'
import type { CategoryId } from '#/changelog/areas'
import { isCategory } from '#/changelog/areas'
import { listReleases } from '#/changelog/releases'
import { DocPage, loadPage } from '#/components/DocPage'
import { Releases, releasesToc } from '#/components/Releases'
import { pageHead } from '#/lib/seo'

const getReleases = createServerFn().handler(() => listReleases())

/** content/docs/changelog.mdx, with the app's releases under it. */
export const Route = createFileRoute('/docs/changelog')({
  // `?area=github` filters the page. Anything else in it is ignored.
  validateSearch: (search: Record<string, unknown>): { area?: CategoryId } =>
    // An explicit undefined: the router keeps a raw key the result leaves out.
    ({ area: isCategory(search.area) ? search.area : undefined }),
  loader: async () => {
    const [page, releases] = await Promise.all([loadPage('changelog'), getReleases()])
    return { page, releases }
  },
  head: ({ loaderData }) => (loaderData ? pageHead(loaderData.page) : {}),
  component: Changelog,
})

function Changelog() {
  const { page, releases } = Route.useLoaderData()
  const { area } = Route.useSearch()
  return (
    <DocPage page={page} toc={releasesToc(releases, area)}>
      <Releases area={area} releases={releases} />
    </DocPage>
  )
}
