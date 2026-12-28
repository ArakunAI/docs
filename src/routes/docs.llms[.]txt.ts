import { groups } from 'virtual:docs/markdown'
import { createFileRoute } from '@tanstack/react-router'
import { llmsTxt, markdownHeaders } from '#/lib/agents'

export const Route = createFileRoute('/docs/llms.txt')({
  server: {
    handlers: {
      GET: () => new Response(llmsTxt(groups), { headers: markdownHeaders }),
      HEAD: () => new Response(null, { headers: markdownHeaders }),
    },
  },
})
