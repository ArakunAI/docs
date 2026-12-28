import assert from 'node:assert/strict'
import { test } from 'node:test'
import { categoryOf } from './areas.ts'
import type { GitHubRelease, Release } from './changelog.ts'
import {
  byWeek,
  changelogMarkdown,
  countByCategory,
  fallback,
  filterReleases,
  fromGitHub,
  withHandNotes,
} from './changelog.ts'
import { entryFrom } from './entry.ts'
import { notes } from './notes.ts'

const onGitHub = (tag_name: string, more: Partial<GitHubRelease> = {}): GitHubRelease => ({
  tag_name,
  body: '## A title\n\n- **Agents:** One.\n- **Fixes:** Two.',
  draft: false,
  html_url: `https://github.com/ArakunAI/arakun/releases/tag/${tag_name}`,
  prerelease: false,
  published_at: '2026-12-27T20:57:36Z',
  ...more,
})

const release = (tag: string, publishedAt: string | null): Release => ({
  tag,
  publishedAt,
  url: '',
  prerelease: false,
  note: null,
})

test('an entry is the title and the areas at the top of the notes, without comments', () => {
  const body =
    '<!--\nHow to write it\n-->\n## Swarms.\n\n- **Swarms:** Up to `4` workers.\n* **Fixes**: It scrolls.\n\n## What’s Changed\n- **Not:** this'
  assert.deepEqual(entryFrom(body), {
    title: 'Swarms',
    changes: [
      ['Swarms', 'Up to 4 workers.'],
      ['Fixes', 'It scrolls.'],
    ],
  })
})

test('GitHub’s generated notes are no entry', () => {
  assert.equal(entryFrom("## What's Changed\n- **Fixes:** a pull request"), null)
  assert.equal(entryFrom('**Full Changelog**: https://github.com/a/b/commits/v1'), null)
  assert.equal(entryFrom(''), null)
})

test('drafts and nightlies are left out', () => {
  const list = [
    onGitHub('v0.51.0'),
    onGitHub('v0.52.0', { draft: true }),
    onGitHub('0.51.1-nightly.202612280300', { prerelease: true }),
  ]
  assert.deepEqual(
    fromGitHub(list).map(({ tag }) => tag),
    ['v0.51.0']
  )
})

test('an entry in notes.ts wins over GitHub', () => {
  const [found] = fromGitHub([onGitHub('v0.16.0')])
  assert.equal(withHandNotes(found).note, notes['v0.16.0'])
  const [other] = fromGitHub([onGitHub('v0.51.0')])
  assert.equal(withHandNotes(other).note?.title, 'A title')
})

test('weeks start on Monday, in UTC', () => {
  const weeks = byWeek([
    release('v3', '2026-12-28T00:00:00Z'),
    release('v2', '2026-12-27T23:59:59Z'),
    release('v1', '2026-12-21T00:00:00Z'),
    release('v0', null),
  ])
  assert.deepEqual(
    weeks.map(({ start, releases }) => [start, ...releases.map(({ tag }) => tag)]),
    [
      ['2026-12-28', 'v3'],
      ['2026-12-21', 'v2', 'v1'],
      ['', 'v0'],
    ]
  )
})

test('a filter keeps only the changes in its category', () => {
  const releases = [...fromGitHub([onGitHub('v0.51.0')]), release('v0.50.0', null)]
  assert.deepEqual(
    filterReleases(releases, 'fixes').map(({ tag, note }) => [tag, note?.changes]),
    [['v0.51.0', [['Fixes', 'Two.']]]]
  )
  assert.deepEqual(
    [...countByCategory(releases)],
    [
      ['agents', 1],
      ['fixes', 1],
    ]
  )
})

test('every area in notes.ts has a category, whatever its case', () => {
  const areas = Object.values(notes).flatMap(({ changes }) => changes.map(([area]) => area))
  assert.deepEqual(
    areas.filter((area) => categoryOf(area) === 'other'),
    [],
    'Add these names to areas.ts.'
  )
  assert.equal(categoryOf(' phone PAGE '), 'platforms')
  assert.equal(categoryOf('Something new'), 'other')
})

test('the Markdown has the page and every release', () => {
  const text = changelogMarkdown('# Changelog\n', [
    ...fromGitHub([onGitHub('v0.51.0')]),
    { ...release('v0.50.0', null), url: 'https://example.com' },
  ])
  assert.equal(
    text,
    `# Changelog

## v0.51.0 (2026-12-27)

**A title**

- **Agents:** One.
- **Fixes:** Two.

GitHub: https://github.com/ArakunAI/arakun/releases/tag/v0.51.0

## v0.50.0

This release has no written notes.

GitHub: https://example.com
`
  )
})

test('without GitHub, the hand-written entries are the changelog', () => {
  assert.equal(fallback().length, Object.keys(notes).length)
  assert.ok(fallback().every(({ note, publishedAt }) => note && publishedAt))
})
