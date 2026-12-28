import assert from 'node:assert/strict'
import { test } from 'node:test'
import { headingIds, slugify } from './slug.ts'

test('a heading keeps the id that links already point at', () => {
  assert.equal(slugify('Settings › General'), 'settings-general')
  assert.equal(slugify("When Arakun can't update itself"), 'when-arakun-can-t-update-itself')
  assert.equal(slugify('Café & crème'), 'cafe-creme')
})

test('the same heading twice on a page gets a number', () => {
  const nextId = headingIds()
  assert.deepEqual(['Limits', 'Limits', 'Limits', '…'].map(nextId), [
    'limits',
    'limits-2',
    'limits-3',
    'section',
  ])
})
