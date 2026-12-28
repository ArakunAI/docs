import assert from 'node:assert/strict'
import { test } from 'node:test'
import { llmsFullTxt, llmsTxt, markdownAt, sitemap } from './agents.ts'

const groups = [
  {
    title: 'Get started',
    pages: [
      { slug: 'index', title: 'Arakun docs', description: 'The app.', markdown: '# Arakun docs\n' },
      { slug: 'install', title: 'Install', description: 'One line.', markdown: '# Install\n' },
    ],
  },
  {
    title: 'Agents',
    pages: [{ slug: 'codex', title: 'Codex', description: 'Its CLI.', markdown: '# Codex\n' }],
  },
]

// Our support system parses these two files. If a test here fails, tell its owners first.
test('llms.txt keeps its format', () => {
  assert.equal(
    llmsTxt(groups),
    `# Arakun docs

> The app.

Every page is also one Markdown file: add .md to its URL. All of them in one file: https://arakun.ai/docs/llms-full.txt

## Get started

- [Arakun docs](https://arakun.ai/docs.md): The app.
- [Install](https://arakun.ai/docs/install.md): One line.

## Agents

- [Codex](https://arakun.ai/docs/codex.md): Its CLI.
`
  )
})

test('llms-full.txt has every page in the order of the sidebar', () => {
  assert.equal(llmsFullTxt(groups), '# Arakun docs\n\n---\n\n# Install\n\n---\n\n# Codex\n')
})

test('a page has one Markdown address', () => {
  assert.equal(markdownAt(groups, '/docs'), '# Arakun docs\n')
  assert.equal(markdownAt(groups, '/docs/install'), '# Install\n')
  assert.equal(markdownAt(groups, '/docs/index'), undefined)
  assert.equal(markdownAt(groups, '/docs/nope'), undefined)
})

test('the sitemap has canonical addresses', () => {
  assert.match(sitemap(groups), /<loc>https:\/\/arakun\.ai\/docs<\/loc>/u)
  assert.match(sitemap(groups), /<loc>https:\/\/arakun\.ai\/docs\/install<\/loc>/u)
})
