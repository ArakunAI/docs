import Link from 'fumadocs-core/link'
import { Accordion, Accordions } from 'fumadocs-ui/components/accordion'
import { Callout } from 'fumadocs-ui/components/callout'
import { Card, Cards } from 'fumadocs-ui/components/card'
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

// The class names are for src/styles.css. Fumadocs' own markup has none to hold on to.
const StyledCallout = (props: ComponentProps<typeof Callout>) => (
  <Callout className="callout" {...props} />
)
const StyledCards = (props: ComponentProps<typeof Cards>) => <Cards className="cards" {...props} />
const StyledCard = (props: ComponentProps<typeof Card>) => <Card className="card" {...props} />

/**
 * What a page can use without an import (astro.config.ts names this file). vite/content.ts
 * has the same list, with the Markdown each one turns into.
 */
const mdxComponents = {
  ...defaultMdxComponents,
  a: PageLink,
  Accordion,
  Accordions: OpenAccordions,
  Callout: StyledCallout,
  Card: StyledCard,
  Cards: StyledCards,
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
