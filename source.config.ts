import { defineConfig } from 'fumadocs-mdx/config'
import type { Root } from 'mdast'
import { headingIds } from './src/slug.ts'
import { remarkFacts } from './vite/remark-facts.ts'

// One counter per page, so a second "Limits" on a page becomes limits-2.
const counters = new WeakMap<Root, ReturnType<typeof headingIds>>()

function slug(root: Root, _heading: unknown, text: string) {
  const nextId = counters.get(root) ?? headingIds()
  counters.set(root, nextId)
  return nextId(text)
}

export default defineConfig({
  mdxOptions: {
    // First, so every other plugin sees the page with its facts filled in.
    remarkPlugins: (plugins) => [remarkFacts, ...plugins],
    remarkHeadingOptions: { slug },
  },
})
