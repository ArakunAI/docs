import { groups } from 'virtual:docs/markdown'
import { createFileRoute } from '@tanstack/react-router'
import { llmsFullTxt, markdownHeaders } from '#/lib/agents'

export const Route = createFileRoute('/docs/llms-full.txt')({
  server: {
    handlers: {
      GET: () => new Response(llmsFullTxt(groups), { headers: markdownHeaders }),
      HEAD: () => new Response(null, { headers: markdownHeaders }),
    },
  },
})
