import type { MdastPluginInput } from 'satteri'
import { factOf, fill } from '../src/facts.ts'
import { headingIds } from '../src/slug.ts'
import { FACT_EXPRESSION } from './remark-facts.ts'

/**
 * What the site's own Markdown compiler (Sätteri, through Fumadocs) does to every page:
 * it fills in `{{version}}` and the other facts, in text, code, links and props, and gives
 * each heading the id of src/slug.ts. Called once per page, so the ids count per page.
 */
export const facts: MdastPluginInput = () => {
  const nextId = headingIds()
  return {
    name: 'arakun-facts',
    text(node, ctx) {
      const value = fill(node.value)
      if (value !== node.value) {
        ctx.setField(node, 'value', value)
      }
    },
    inlineCode(node, ctx) {
      const value = fill(node.value)
      if (value !== node.value) {
        ctx.setField(node, 'value', value)
      }
    },
    code(node, ctx) {
      const value = fill(node.value)
      if (value !== node.value) {
        ctx.setField(node, 'value', value)
      }
    },
    link(node, ctx) {
      const url = fill(node.url)
      if (url !== node.url) {
        ctx.setField(node, 'url', url)
      }
    },
    // MDX reads `{{version}}` in running text as an expression that holds `{version}`.
    mdxTextExpression(node, ctx) {
      const name = FACT_EXPRESSION.exec(node.value)?.groups?.name
      if (name) {
        ctx.replaceNode(node, { type: 'text', value: factOf(name) })
      }
    },
    mdxJsxFlowElement(node, ctx) {
      for (const attribute of node.attributes) {
        if (attribute.type === 'mdxJsxAttribute' && typeof attribute.value === 'string') {
          const value = fill(attribute.value)
          if (value !== attribute.value) {
            ctx.setAttribute(node, attribute.name, value)
          }
        }
      }
    },
    heading(node, ctx) {
      // Fumadocs keeps an id that is already there, and makes its own for the rest.
      const data = { ...node.data } as Record<string, unknown>
      const id = nextId(fill(ctx.textContent(node)))
      ctx.setField(node, 'data', { ...data, hProperties: { ...(data.hProperties as object), id } })
    },
  }
}
