import { groups } from 'virtual:docs/markdown'
import type { APIRoute } from 'astro'
import { sitemap } from '#/lib/agents'

export const prerender = false

const headers = {
  'content-type': 'application/xml; charset=utf-8',
  'cache-control': 'public, max-age=3600',
}

export const GET: APIRoute = () => new Response(sitemap(groups), { headers })
