import { createRootRoute, HeadContent, Scripts } from '@tanstack/react-router'
import { RootProvider } from 'fumadocs-ui/provider/tanstack'
import type { ReactNode } from 'react'
import { lazy, useEffect } from 'react'
import { DocsLink } from '#/components/DocsLink'
import { site } from '#/facts'
import { startAnalytics } from '#/lib/analytics'
import appCss from '#/styles.css?url'

// Its own file, loaded after the page: most visits never search.
const SearchDialog = lazy(async () => ({
  default: (await import('#/components/SearchDialog')).SearchDialog,
}))

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      // A page sets its own; this one is for the 404.
      { title: `Page not found · ${site.name} docs` },
      { property: 'og:site_name', content: site.name },
      { property: 'og:image:width', content: '1200' },
      { property: 'og:image:height', content: '630' },
      { name: 'twitter:card', content: 'summary_large_image' },
      { name: 'theme-color', content: '#0b0b0b' },
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      { rel: 'icon', type: 'image/svg+xml', href: '/docs/favicon.svg' },
      { rel: 'apple-touch-icon', sizes: '180x180', href: '/docs/apple-touch-icon.png' },
    ],
  }),
  shellComponent: RootDocument,
})

function RootDocument({ children }: { children: ReactNode }) {
  useEffect(startAnalytics, [])
  // A tab left open across a deploy asks for page chunks the new build no longer has. A
  // reload gets the new build.
  useEffect(() => {
    const reload = () => location.reload()
    addEventListener('vite:preloadError', reload)
    return () => removeEventListener('vite:preloadError', reload)
  }, [])
  return (
    // Dark until next-themes' script has read the visitor's choice, before the first paint.
    <html className="dark" lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        <RootProvider
          components={{ Link: DocsLink }}
          search={{ SearchDialog }}
          // The website keeps the visitor's theme in localStorage under next-themes' own
          // key, `theme`, with the same values, so the choice carries over.
          theme={{ hotKey: false }}
        >
          {children}
        </RootProvider>
        <Scripts />
      </body>
    </html>
  )
}
