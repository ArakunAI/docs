import assert from 'node:assert/strict'
import { test } from 'node:test'
import { facts } from '../src/facts.ts'
import { navigationProblems, pageProblems, parsePage, readContent, readGroups } from './content.ts'

const page = (body: string, slug = 'test') =>
  parsePage(slug, `---\ntitle: Test\ndescription: A page.\n---\n\n${body}\n`)

test('the real docs pass every check', async () => {
  assert.ok((await readContent(process.cwd())).length > 0)
})

test('facts are filled in text, code, links and props', () => {
  const { markdown } = page(
    'v{{version}} and `v{{version}}`\n\n```sh\ncurl {{installUrl}}\n```\n\n[Mail](mailto:{{privacyEmail}})\n\n<Callout title="v{{version}}">\nHi\n</Callout>'
  )
  assert.ok(markdown.includes(`v${facts.version} and \`v${facts.version}\``))
  assert.ok(markdown.includes(`curl ${facts.installUrl}`))
  assert.ok(markdown.includes(`(mailto:${facts.privacyEmail})`))
  assert.ok(markdown.includes(`> **Note:** **v${facts.version}**`))
})

test('a page the site can not show fails, and the error names the file', () => {
  assert.throws(() => page('{{nope}}'), /test\.mdx: \{\{nope\}\} is not a fact/u)
  assert.throws(() => page('`{{nope}}`'), /\{\{nope\}\} is not a fact/u)
  assert.throws(() => page('<Frame>x</Frame>'), /<Frame> is not a component/u)
  assert.throws(() => page('{1 + 1}'), /is an expression/u)
  assert.throws(() => page('<Accordion title="a">x</Accordion>'), /directly in <Accordions>/u)
  assert.throws(
    () => parsePage('test', '---\ntitle: v{{version}}\ndescription: x\n---\n'),
    /frontmatter can not use a fact/u
  )
  assert.throws(() => parsePage('test', '# No frontmatter'), /needs a title and a description/u)
})

test('components read as plain Markdown', () => {
  assert.ok(
    page('<Callout type="warn">\nCareful.\n</Callout>').markdown.includes('> **Warning:** Careful.')
  )
  assert.ok(
    page(
      '<Cards>\n<Card title="Install" href="/docs/install">\nOne line.\n</Card>\n</Cards>'
    ).markdown.includes('- [Install](https://arakun.ai/docs/install): One line.')
  )
  assert.ok(page('```sh tab="Windows"\nls\n```').markdown.includes('```sh Windows\n'))
})

test('links must go somewhere', () => {
  const problems = (body: string) =>
    pageProblems([page(body), page('## There', 'other')], ['a-dark.webp'])
  assert.deepEqual(problems('[a](/docs/other#there) [b](#c)\n\n## C'), [])
  assert.match(problems('[a](/docs/nope)').join(), /\/docs\/nope goes to no page/u)
  assert.match(problems('[a](/docs/other#nope)').join(), /goes to no heading on that page/u)
  assert.match(problems('[a](#nope)').join(), /is no heading on this page/u)
  assert.match(problems('[a](/changelog)').join(), /is not a page of the docs/u)
  assert.match(problems('[a](/docs/index)').join(), /goes to no page/u)
  assert.equal(problems('<Screenshot name="a" alt="A" />').length, 5)
})

test('every page is in the navigation once, and every entry has a page', () => {
  assert.deepEqual(readGroups(['---[Rocket]Get started---', 'index', '---Agents---', 'codex']), [
    { title: 'Get started', slugs: ['index'] },
    { title: 'Agents', slugs: ['codex'] },
  ])
  assert.throws(() => readGroups(['index']), /before the first group/u)
  const problems = navigationProblems(['a', 'a', 'gone'], ['a', 'lost']).join('\n')
  assert.match(problems, /lost\.mdx is not in/u)
  assert.match(problems, /lists "gone"/u)
  assert.match(problems, /lists "a" twice/u)
})
