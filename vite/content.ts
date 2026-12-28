import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { Code, Nodes, Root, RootContent } from 'mdast'
import { remark } from 'remark'
import remarkFrontmatter from 'remark-frontmatter'
import remarkGfm from 'remark-gfm'
import remarkMdx from 'remark-mdx'
import { parse as parseYaml } from 'yaml'
import { site } from '../src/facts.ts'
import { headingIds } from '../src/slug.ts'
import { remarkFacts, visit } from './remark-facts.ts'

/**
 * Reads content/docs for everything that is not the page itself: the navigation, each
 * page as plain Markdown for agents, and the checks that stop a build.
 */

export const CONTENT_DIR = 'content/docs'
const IMAGES_DIR = 'public/docs/images'

export interface Page {
  description: string
  /** The page as Markdown, served at /docs/<slug>.md and in llms-full.txt. */
  markdown: string
  slug: string
  title: string
}

export interface Group {
  pages: Page[]
  title: string
}

type JsxNode = Extract<Nodes, { type: 'mdxJsxFlowElement' | 'mdxJsxTextElement' }>
type Attrs = Record<string, unknown>

const SEPARATOR = /^---(?:\[\w+\])?(?<title>.+)---$/u
const COMMENT = /^\s*\/\*[\s\S]*\*\/\s*$/u
const STRING_LITERAL = /^\s*"(?:[^"\\]|\\.)*"\s*$/u
const CODE_LABEL = /(?:^|\s)(?:tab|title)="(?<label>[^"]*)"/u
const BLANK_LINES = /\n\n+/gu
const LINE_START = /^/gmu
const DOCS_LINK = /(?<open>\]\()\/docs(?=[/#)])/gu
const DOCS_URL = /^\/docs(?:\/(?<slug>[a-z0-9-]+))?(?<hash>#.+)?$/u

const parser = remark().use(remarkMdx).use(remarkFrontmatter).use(remarkGfm).use(remarkFacts)
// Without the MDX syntax: with it, a plain `<` or `{` in the text would come out escaped.
const printer = remark().use(remarkGfm).data('settings', { bullet: '-' })

const print = (children: RootContent[]) => printer.stringify({ type: 'root', children }).trim()
const raw = (value: string): RootContent => ({ type: 'html', value })

const calloutLabels: Record<string, string> = {
  error: 'Danger',
  idea: 'Tip',
  info: 'Note',
  success: 'Check',
  warn: 'Warning',
}

const inline = (_: Attrs, children: string) => children

export const screenshotPath = (name: string, theme: 'dark' | 'light') =>
  `${site.docsPath}/images/${name}-${theme}.webp`

/**
 * Every component a page may use, as plain Markdown. A page with any other fails the
 * build, so nothing is ever missing from the copy that agents read.
 */
const components: Record<string, (attrs: Attrs, children: string) => string> = {
  Accordion: (a, children) => `**${a.title}**\n\n${children}`,
  Accordions: inline,
  Callout: (a, children) => {
    const label = `**${calloutLabels[String(a.type ?? 'info')]}:**`
    const text = a.title ? `${label} **${a.title}**\n\n${children}` : `${label} ${children}`
    return text.replace(LINE_START, '> ')
  },
  Card: (a, children) =>
    `- [${a.title}](${a.href})${children ? `: ${children.replace(BLANK_LINES, ' ')}` : ''}`,
  Cards: (_, children) => children.replace(BLANK_LINES, '\n'),
  // One picture is enough for an agent, so it gets the light one.
  Screenshot: (a) => `![${a.alt}](${screenshotPath(String(a.name), 'light')})`,
  Step: inline,
  Steps: inline,
  Tab: (a, children) => `**${a.value}**\n\n${children}`,
  Tabs: inline,
  kbd: (_, children) => `\`${children}\``,
}

/** These draw nothing without the one around them: React throws, and the page comes out empty. */
const parents: Record<string, string> = {
  Accordion: 'Accordions',
  Card: 'Cards',
  Step: 'Steps',
  Tab: 'Tabs',
}

function checkParents(node: Nodes, parent?: string) {
  const name = 'name' in node ? (node.name ?? undefined) : undefined
  const needed = name && Object.hasOwn(parents, name) ? parents[name] : undefined
  if (needed && needed !== parent) {
    throw new Error(`<${name}> must be directly in <${needed}>`)
  }
  for (const child of 'children' in node ? node.children : []) {
    checkParents(child, name)
  }
}

/** An element's props. A prop in braces, such as an icon, has no place in Markdown. */
function attributesOf(node: JsxNode): Attrs {
  return Object.fromEntries(
    node.attributes.flatMap((attribute) =>
      attribute.type === 'mdxJsxAttribute' && typeof attribute.value === 'string'
        ? [[attribute.name, attribute.value]]
        : []
    )
  )
}

function plainNode(node: RootContent): RootContent | null {
  switch (node.type) {
    case 'mdxjsEsm':
    case 'yaml':
      return null
    case 'mdxFlowExpression':
    case 'mdxTextExpression':
      if (COMMENT.test(node.value)) {
        return null
      }
      // {"`"} is how a page writes a backtick inside <kbd>.
      if (STRING_LITERAL.test(node.value)) {
        return { type: 'text', value: JSON.parse(node.value) as string }
      }
      throw new Error(`{${node.value}} is an expression. Write the text out`)
    case 'mdxJsxFlowElement':
    case 'mdxJsxTextElement': {
      const render = Object.hasOwn(components, node.name ?? '')
        ? components[node.name ?? '']
        : undefined
      if (!render) {
        throw new Error(
          `<${node.name}> is not a component the docs can use. Use one of: ${Object.keys(components).join(', ')} (vite/content.ts)`
        )
      }
      return raw(render(attributesOf(node), print(plain(node.children as RootContent[]))))
    }
    case 'code':
      return { ...node, meta: labelOf(node) }
    default:
      return 'children' in node
        ? ({ ...node, children: plain(node.children as RootContent[]) } as RootContent)
        : node
  }
}

/** ```sh tab="Windows" reads as ```sh Windows, which is how agents have always got it. */
const labelOf = (node: Code) => CODE_LABEL.exec(node.meta ?? '')?.groups?.label ?? node.meta

/** Turns components, imports and expressions into plain Markdown, depth first. */
const plain = (nodes: RootContent[]): RootContent[] =>
  nodes.map(plainNode).filter((node) => node !== null)

function textOf(node: Nodes): string {
  if (node.type === 'text' || node.type === 'inlineCode') {
    return node.value
  }
  return 'children' in node ? node.children.map(textOf).join('') : ''
}

export interface ParsedPage extends Page {
  /** The ids of its headings, for links that end in #<id>. */
  ids: Set<string>
  /** Where its links go: only the ones that start with / or #. */
  links: string[]
  screenshots: string[]
}

function readTree(tree: Root) {
  const nextId = headingIds()
  const ids = new Set<string>()
  const links: string[] = []
  const screenshots: string[] = []
  const addLink = (url: string) => {
    if (url.startsWith('/') || url.startsWith('#')) {
      links.push(url)
    }
  }
  visit(tree, (node) => {
    if (node.type === 'heading') {
      ids.add(nextId(textOf(node)))
    } else if (node.type === 'link' || node.type === 'definition') {
      addLink(node.url)
    } else if (node.type === 'mdxJsxFlowElement' || node.type === 'mdxJsxTextElement') {
      const { href, name } = attributesOf(node)
      if (typeof href === 'string') {
        addLink(href)
      }
      if (node.name === 'Screenshot') {
        screenshots.push(String(name))
      }
    }
  })
  return { ids, links, screenshots }
}

/** Reads one page. Throws, with the file in the message, on anything the site can't show. */
export function parsePage(slug: string, source: string): ParsedPage {
  try {
    const tree = parser.parse(source)
    parser.runSync(tree)
    checkParents(tree)
    const yaml = tree.children.find((node) => node.type === 'yaml')
    const { title, description } = ((yaml && parseYaml(yaml.value)) ?? {}) as Partial<Page>
    if (!(title && description)) {
      throw new Error('the frontmatter needs a title and a description')
    }
    if (yaml?.value.includes('{{')) {
      throw new Error('the frontmatter can not use a fact such as {{version}}. Write it out')
    }
    const body = print(plain(tree.children)).replace(DOCS_LINK, `$<open>${site.docsUrl}`)
    return {
      slug,
      title,
      description,
      markdown: `# ${title}\n\n> ${description}\n\n${body}\n`,
      ...readTree(tree),
    }
  } catch (error) {
    throw new Error(`${CONTENT_DIR}/${slug}.mdx: ${(error as Error).message}`, { cause: error })
  }
}

/** The groups in meta.json: a separator starts one, and the pages after it are in it. */
export function readGroups(entries: string[]): { slugs: string[]; title: string }[] {
  const groups: { slugs: string[]; title: string }[] = []
  for (const entry of entries) {
    const title = SEPARATOR.exec(entry)?.groups?.title
    const group = groups.at(-1)
    if (title) {
      groups.push({ title, slugs: [] })
    } else if (group) {
      group.slugs.push(entry)
    } else {
      throw new Error(`${CONTENT_DIR}/meta.json: "${entry}" comes before the first group`)
    }
  }
  return groups
}

/** Every problem with the navigation: a page in no group, a listed page with no file. */
export function navigationProblems(listed: string[], files: string[]): string[] {
  const meta = `${CONTENT_DIR}/meta.json`
  return [
    ...files
      .filter((slug) => !listed.includes(slug))
      .map((slug) => `${CONTENT_DIR}/${slug}.mdx is not in ${meta}, so no one can find it`),
    ...listed
      .filter((slug) => !files.includes(slug))
      .map((slug) => `${meta} lists "${slug}", but ${CONTENT_DIR}/${slug}.mdx does not exist`),
    ...listed
      .filter((slug, index) => listed.indexOf(slug) !== index)
      .map((slug) => `${meta} lists "${slug}" twice`),
  ]
}

function linkProblem(url: string, from: ParsedPage, pages: Map<string, ParsedPage>) {
  if (url.startsWith('#')) {
    return from.ids.has(url.slice(1)) ? undefined : `${url} is no heading on this page`
  }
  const match = DOCS_URL.exec(url)
  if (!match) {
    return `${url} is not a page of the docs. Link to the website with its full URL`
  }
  const { slug = 'index', hash } = match.groups ?? {}
  const page = match.groups?.slug === 'index' ? undefined : pages.get(slug)
  if (!page) {
    return `${url} goes to no page`
  }
  return hash && !page.ids.has(hash.slice(1)) ? `${url} goes to no heading on that page` : undefined
}

/** Every link that leads nowhere and every screenshot with a file missing. */
export function pageProblems(pages: ParsedPage[], images: string[]): string[] {
  const bySlug = new Map(pages.map((page) => [page.slug, page]))
  return pages.flatMap((page) => {
    const links = page.links.map((url) => linkProblem(url, page, bySlug)).filter(Boolean)
    const missing = page.screenshots.flatMap((name) =>
      ['dark', 'light']
        .flatMap((theme) => ['', '-720', '-1440'].map((size) => `${name}-${theme}${size}.webp`))
        .filter((file) => !images.includes(file))
        .map((file) => `the screenshot ${IMAGES_DIR}/${file} does not exist`)
    )
    return [...links, ...missing].map((problem) => `${CONTENT_DIR}/${page.slug}.mdx: ${problem}`)
  })
}

/** The pages in the sidebar's order. Throws with every problem at once. */
export async function readContent(root: string): Promise<Group[]> {
  const dir = join(root, CONTENT_DIR)
  const [names, images, meta] = await Promise.all([
    readdir(dir),
    readdir(join(root, IMAGES_DIR)),
    readFile(join(dir, 'meta.json'), 'utf8'),
  ])
  const files = names.filter((name) => name.endsWith('.mdx')).map((name) => name.slice(0, -4))
  const groups = readGroups((JSON.parse(meta) as { pages: string[] }).pages)
  const problems = navigationProblems(
    groups.flatMap((group) => group.slugs),
    files
  )
  const parsed: ParsedPage[] = []
  for (const slug of files) {
    try {
      // biome-ignore lint/performance/noAwaitInLoops: small local files, and the order keeps the errors stable.
      parsed.push(parsePage(slug, await readFile(join(dir, `${slug}.mdx`), 'utf8')))
    } catch (error) {
      problems.push((error as Error).message)
    }
  }
  // A page that failed to parse would make every link to it look broken too.
  if (parsed.length === files.length) {
    problems.push(...pageProblems(parsed, images))
  }
  if (problems.length > 0) {
    throw new Error(`The docs have ${problems.length} problem(s):\n- ${problems.join('\n- ')}`)
  }
  const bySlug = new Map(parsed.map((page) => [page.slug, page]))
  return groups.map((group) => ({
    title: group.title,
    pages: group.slugs
      .map((slug) => bySlug.get(slug))
      .filter((page) => page !== undefined)
      .map(({ description, markdown, slug, title }) => ({ slug, title, description, markdown })),
  }))
}

let built: Promise<Group[]> | undefined

/** The same for a build, which reads the pages once for all its steps. */
export function readContentOnce(root: string): Promise<Group[]> {
  built ??= readContent(root)
  return built
}
