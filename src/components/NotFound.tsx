import Link from 'fumadocs-core/link'
import { buttonVariants } from 'fumadocs-ui/components/ui/button'
import { useSearchContext } from 'fumadocs-ui/contexts/search'
import { DocsPage } from 'fumadocs-ui/layouts/notebook/page'
import { site } from '#/facts'
import { Raccoon } from './Raccoon'

const START_HERE = [
  { title: 'Install Arakun', slug: 'install' },
  { title: 'Start a session', slug: 'start-a-session' },
  { title: 'The arakun command', slug: 'the-arakun-command' },
  { title: 'Keyboard shortcuts', slug: 'keyboard-shortcuts' },
]

/** What an address the docs don't have shows. It is sent with status 404. */
function NotFoundText() {
  const { setOpenSearch } = useSearchContext()
  return (
    <div className="not-found">
      <Raccoon />
      <p className="mono-label">404</p>
      <h1 className="text-3xl font-semibold">This page does not exist</h1>
      <p className="text-fd-muted-foreground">
        It may have moved, or the link has a typo. Search the docs, or start with one of these.
      </p>
      <ul className="not-found-links">
        {START_HERE.map(({ title, slug }) => (
          <li key={slug}>
            <Link href={`${site.docsPath}/${slug}`}>{title}</Link>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        <button
          className={buttonVariants({ variant: 'primary', className: 'px-3 py-2' })}
          onClick={() => setOpenSearch(true)}
          type="button"
        >
          Search the docs
        </button>
        <Link
          className={buttonVariants({ variant: 'secondary', className: 'px-3 py-2' })}
          href={site.docsPath}
        >
          Docs home
        </Link>
        <a
          className={buttonVariants({ variant: 'secondary', className: 'px-3 py-2' })}
          href={`${site.url}/help`}
        >
          Get help
        </a>
      </div>
    </div>
  )
}

/** For an address under /docs/, inside the docs' header and sidebar. */
export const DocNotFound = () => (
  <DocsPage breadcrumb={{ enabled: false }} footer={{ enabled: false }}>
    <NotFoundText />
  </DocsPage>
)

/** For any other address that reaches this Worker, such as /docsx. */
export const NotFound = () => (
  <main id="not-found-page">
    <NotFoundText />
  </main>
)
