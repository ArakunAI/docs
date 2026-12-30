import { groups } from 'virtual:docs/markdown'
import type { APIRoute } from 'astro'
import { llmsFullTxt, markdownHeaders } from '#/lib/agents'

// On request, so it is sent as Markdown: a file named .txt would be sent as plain text.
export const prerender = false

export const GET: APIRoute = () => new Response(llmsFullTxt(groups), { headers: markdownHeaders })
