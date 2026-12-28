import { createFileRoute } from '@tanstack/react-router'
import { DocPage, loadPage } from '#/components/DocPage'
import { pageHead } from '#/lib/seo'

/** The docs home, from content/docs/index.mdx. */
export const Route = createFileRoute('/docs/')({
  loader: () => loadPage(''),
  head: ({ loaderData }) => (loaderData ? pageHead(loaderData) : {}),
  component: Home,
})

function Home() {
  return <DocPage page={Route.useLoaderData()} />
}
