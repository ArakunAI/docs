import { groups } from 'virtual:docs/markdown'
import { createFileRoute } from '@tanstack/react-router'
import { sitemap } from '#/lib/agents'

const headers = {
  'content-type': 'application/xml; charset=utf-8',
  'cache-control': 'public, max-age=3600',
}

export const Route = createFileRoute('/docs/sitemap.xml')({
  server: {
    handlers: {
      GET: () => new Response(sitemap(groups), { headers }),
      HEAD: () => new Response(null, { headers }),
    },
  },
})
