import type { Nodes, Root } from 'mdast'
import { factOf, fill } from '../src/facts.ts'

// MDX reads `{{version}}` in running text as an expression that holds `{version}`.
export const FACT_EXPRESSION = /^\s*\{\s*(?<name>\w+)\s*\}\s*$/u

/** Calls `fn` on a node and everything in it, parents first. */
export function visit(node: Nodes, fn: (node: Nodes) => void) {
  fn(node)
  if ('children' in node) {
    for (const child of node.children) {
      visit(child, fn)
    }
  }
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
  // The site reads the frontmatter as written, so a fact filled here would not reach it.
  if (node.type === 'yaml') {
    return
  }
  if (!fillExpression(node) && 'value' in node) {
    node.value = fill(node.value)
  }
  if ('url' in node) {
    node.url = fill(node.url)
  }
  const isElement = node.type === 'mdxJsxFlowElement' || node.type === 'mdxJsxTextElement'
  for (const attribute of isElement ? node.attributes : []) {
    if (typeof attribute.value === 'string') {
      attribute.value = fill(attribute.value)
    }
  }
}

/**
 * Fills in `{{version}}` and the other facts everywhere in a page, code and props too. For
 * the Markdown copies of vite/content.ts; satteri-facts.ts does the same for the site.
 */
export function remarkFacts() {
  return (tree: Root) => visit(tree, fillNode)
}
