import { loader } from 'fumadocs-core/source'
import { pageSchema } from 'fumadocs-core/source/schema'
import { defineDocs } from 'fumadocs-mdx/macro'
import type { LucideIcon } from 'lucide-react'
import {
  Bot,
  Compass,
  History,
  LayoutPanelLeft,
  Palette,
  Radar,
  Rocket,
  Terminal,
} from 'lucide-react'
import { z } from 'zod'
import { site } from '#/facts'

/**
 * The icons a group in content/docs/meta.json can have. A list, because Fumadocs' own
 * lucide plugin puts every lucide icon in the Worker.
 */
const icons: Record<string, LucideIcon> = {
  Bot,
  Compass,
  History,
  LayoutPanelLeft,
  Palette,
  Radar,
  Rocket,
  Terminal,
}

const docs = defineDocs({
  dir: 'content/docs',
  docs: {
    schema: pageSchema.extend({
      title: z.string(),
      description: z.string(),
      /** A shorter name for the sidebar. */
      sidebarTitle: z.string().optional(),
    }),
    // vite/docs.ts makes the Markdown. A second copy here would go to every browser.
    postprocess: { includeProcessedMarkdown: false },
  },
})

export const source = loader(docs.toFumadocsSource(), {
  baseUrl: site.docsPath,
  icon(name) {
    if (!name) {
      return
    }
    const Icon = icons[name]
    if (!Icon) {
      throw new Error(`The icon "${name}" is not in src/lib/source.tsx`)
    }
    return <Icon />
  },
  pageTree: {
    transformers: [
      {
        file(node, path) {
          const file = path ? this.storage.read(path) : undefined
          const name = file?.format === 'page' ? file.data.sidebarTitle : undefined
          return name ? { ...node, name } : node
        },
      },
    ],
  },
})

/** The compiled pages alone, for the browser. */
export const docsClient = docs.client()
