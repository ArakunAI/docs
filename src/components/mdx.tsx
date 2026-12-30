import Link from 'fumadocs-core/link'
import { Accordion, Accordions } from 'fumadocs-ui/components/accordion'
import { Step, Steps } from 'fumadocs-ui/components/steps'
import { Tab, Tabs } from 'fumadocs-ui/components/tabs'
import { DocsBody } from 'fumadocs-ui/layouts/notebook/page'
import defaultMdxComponents from 'fumadocs-ui/mdx'
import type { MDXComponents } from 'mdx/types'
import type { ComponentProps } from 'react'
import { isWebsite } from '#/lib/paths'
import { Screenshot } from './Screenshot'

/** A link in a page. Other sites open in a new tab; the website is part of the same site. */
function PageLink({ href = '', ...props }: ComponentProps<'a'>) {
  return <Link external={isWebsite(href) ? false : undefined} href={href} {...props} />
}

/** More than one can be open, so a reader can compare two answers. */
const OpenAccordions = (props: ComponentProps<typeof Accordions>) => (
  <Accordions multiple {...props} />
)

/**
 * What a page can use without an import (astro.config.ts names this file). vite/content.ts
 * has the same list, with the Markdown each one turns into.
 */
const mdxComponents = {
  ...defaultMdxComponents,
  a: PageLink,
  Accordion,
  Accordions: OpenAccordions,
  Screenshot,
  Step,
  Steps,
  Tab,
  Tabs,
  // Around the whole page: the text styles only reach what is directly inside this element.
  wrapper: DocsBody,
} satisfies MDXComponents

// The Fumadocs integration draws every page with this file's default export.
export default mdxComponents
