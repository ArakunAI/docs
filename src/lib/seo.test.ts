import assert from 'node:assert/strict'
import { test } from 'node:test'
import { pageHead, tabTitle } from './seo.ts'

const page = { slug: 'install', title: 'Install Arakun', group: 'Get started', description: 'x' }

test('the tab says what a page is about, in about 60 characters', () => {
  assert.equal(tabTitle(page), 'Install Arakun · Arakun documentation')
  assert.equal(
    tabTitle({ ...page, title: 'Codex', group: 'Agents' }),
    'Use Codex in Arakun · Arakun documentation'
  )
  const long = 'Open pages and files beside the conversation'
  assert.equal(tabTitle({ ...page, title: long }), `${long} · Arakun docs`)
})

test('structured data can not close its script tag', () => {
  const [script] = pageHead({ ...page, title: '</script><b>' }).scripts
  assert.ok(!script?.children.includes('</script>'))
})
