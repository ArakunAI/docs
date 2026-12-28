import { createFileRoute } from '@tanstack/react-router'
import { DocPage, loadPage } from '#/components/DocPage'
import { DocNotFound } from '#/components/NotFound'
import { pageHead } from '#/lib/seo'

/** A page of the docs, from content/docs/<slug>.mdx. */
export const Route = createFileRoute('/docs/$')({
  loader: ({ params }) => loadPage(params._splat ?? ''),
  head: ({ loaderData }) => (loaderData ? pageHead(loaderData) : {}),
  component: Page,
  // Here and not on the layout, which it would replace.
  notFoundComponent: DocNotFound,
})

function Page() {
  return <DocPage page={Route.useLoaderData()} />
}
