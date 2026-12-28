import assert from 'node:assert/strict'
import { test } from 'node:test'
import { prefersMarkdown } from './accept.ts'

test('only a client that prefers Markdown gets it', () => {
  assert.equal(prefersMarkdown('text/markdown'), true)
  assert.equal(prefersMarkdown('text/markdown, text/html;q=0.9'), true)
  assert.equal(prefersMarkdown('text/markdown, */*'), true)
  assert.equal(prefersMarkdown('text/markdown;q=0.5, */*;q=1'), false)
  assert.equal(prefersMarkdown('text/markdown;q=0'), false)
  assert.equal(prefersMarkdown('text/html,application/xhtml+xml,*/*;q=0.8'), false)
  assert.equal(prefersMarkdown('*/*'), false)
  assert.equal(prefersMarkdown(null), false)
})
