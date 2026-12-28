import { replaceSource } from 'fumadocs-core/mdx-plugins/stringifier'
import type { Nodes, Root } from 'mdast'
import { facts } from '../src/facts.ts'

const FACT = /\{\{\s*(?<name>\w+)\s*\}\}/gu
// MDX reads `{{version}}` in running text as an expression that holds `{version}`.
const FACT_EXPRESSION = /^\s*\{\s*(?<name>\w+)\s*\}\s*$/u

/** Calls `fn` on a node and everything in it, parents first. */
export function visit(node: Nodes, fn: (node: Nodes) => void) {
  fn(node)
  if ('children' in node) {
    for (const child of node.children) {
      visit(child, fn)
    }
  }
}

function factOf(name: string): string {
  if (!Object.hasOwn(facts, name)) {
    throw new Error(
      `{{${name}}} is not a fact. Use one of: ${Object.keys(facts).join(', ')} (src/facts.ts)`
    )
  }
  return facts[name as keyof typeof facts]
}

type File = Parameters<typeof replaceSource>[0]

const fill = (text: string) => text.replace(FACT, (_, name: string) => factOf(name))

/** Text next to text becomes one node, as if the page had the value written out. */
function joinText(node: Nodes) {
  if (!('children' in node)) {
    return
  }
  const joined: Nodes[] = []
  for (const child of node.children) {
    const last = joined.at(-1)
    if (child.type === 'text' && last?.type === 'text') {
      last.value += child.value
      // The search index cuts its text from the page by position.
      if (last.position && child.position) {
        last.position = { ...last.position, end: child.position.end }
      }
    } else {
      joined.push(child)
    }
  }
  node.children = joined as typeof node.children
}

/** A fact in running text is an expression to MDX. Returns false for any other node. */
function fillExpression(node: Nodes): boolean {
  if (node.type !== 'mdxTextExpression' && node.type !== 'mdxFlowExpression') {
    return false
  }
  const name = FACT_EXPRESSION.exec(node.value)?.groups?.name
  if (name) {
    Object.assign(node, { type: 'text', value: factOf(name), data: undefined })
  }
  return true
}

function fillNode(node: Nodes) {
  // Fumadocs reads the frontmatter itself, so a fact filled here would not reach the page.
  if (node.type === 'yaml') {
    return
  }
  if (!fillExpression(node) && 'value' in node) {
    node.value = fill(node.value)
  }
  if ('url' in node) {
    node.url = fill(node.url)
  }
  for (const attribute of 'attributes' in node ? node.attributes : []) {
    if (typeof attribute.value === 'string') {
      attribute.value = fill(attribute.value)
    }
  }
}

/**
 * Fumadocs takes the text for search from the page as written, not from the tree, so it
 * needs the filled text of each piece as well.
 */
function fillSource(node: Nodes, file: File) {
  const start = node.position?.start.offset
  const end = node.position?.end.offset
  if (node.type === 'yaml' || 'children' in node || start === undefined || end === undefined) {
    return
  }
  const written = String(file).slice(start, end)
  const filled = fill(written)
  if (filled !== written) {
    replaceSource(file, node, filled)
  }
}

/** Fills in `{{version}}` and the other facts everywhere in a page, code and props too. */
export function remarkFacts() {
  return (tree: Root, file: File) => {
    visit(tree, (node) => fillSource(node, file))
    visit(tree, fillNode)
    visit(tree, joinText)
  }
}
