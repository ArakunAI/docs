import { getCollection } from 'astro:content'
import { groups } from 'virtual:docs/markdown'
import { toFumadocsSource } from '@fumadocs/astro/source'
import { loader } from 'fumadocs-core/source'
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
import { site } from '#/facts'
import type { PageInfo } from './seo'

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

export const source = loader(
  toFumadocsSource(await getCollection('docs'), await getCollection('meta')),
  {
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
  }
)

/** The sidebar, in a form that can go to the browser. */
export const pageTree = () => source.serializePageTree(source.getPageTree())

type DocsPage = ReturnType<typeof source.getPages>[number]

/** What the head, the title block and the preview card say about a page. */
export function pageInfo(page: DocsPage): PageInfo {
  const slug = page.slugs.at(-1) ?? 'index'
  return {
    slug,
    title: page.data.title,
    description: page.data.description,
    group: groups.find(({ pages }) => pages.some((p) => p.slug === slug))?.title ?? '',
  }
}
