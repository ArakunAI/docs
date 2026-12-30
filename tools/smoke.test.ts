import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { after, before, test } from 'node:test'
import type { PreviewServer } from 'astro'
import { preview } from 'astro'
import { facts } from '../src/facts.ts'
import { CONTENT_DIR, parsePage, readContent } from '../vite/content.ts'

/**
 * Runs the Worker from `pnpm run build` and loads every page and every file the pages name.
 * A file outside /docs would go to the website's Worker, and a page can come out without
 * its text. Neither one stops a build, so this looks.
 */

const URLS = /(?:src|href)="(?<url>\/[^"#]*)/gu
const CSS_URLS = /url\(["']?(?<url>\/[^"')]+)/gu
const HEADING = /<h[1-6][^>]*\sid="(?<id>[^"]+)"/gu
const PAGE = 'id="nd-page"'
const CURRENT = /<a [^>]*data-active="true"[^>]*>/gu

const groups = await readContent(process.cwd())
const pages = await Promise.all(
  groups
    .flatMap((group) => group.pages)
    .map(async ({ slug }) => parsePage(slug, await readFile(`${CONTENT_DIR}/${slug}.mdx`, 'utf8')))
)
let server: PreviewServer
let base: string

const load = async (path: string, accept = 'text/html') => {
  const response = await fetch(base + path, { headers: { accept }, redirect: 'manual' })
  return { body: await response.text(), response }
}
const search = async (body: string) => {
  const response = await fetch(`${base}/docs/api/search`, { method: 'POST', body })
  assert.equal(response.status, 200)
  return response.text()
}
const urlsIn = (text: string, pattern: RegExp) =>
  [...text.matchAll(pattern)].map((match) => (match.groups?.url ?? '').replaceAll('&amp;', '&'))

before(async () => {
  server = await preview({ logLevel: 'error', server: { port: 4818 } })
  base = `http://${server.host ?? 'localhost'}:${server.port}`
})
after(() => server.stop())

test('every page has its content, and every file it names is under /docs', async () => {
  const urls = new Set<string>()
  for (const { ids, slug } of pages) {
    const path = slug === 'index' ? '/docs' : `/docs/${slug}`
    // biome-ignore lint/performance/noAwaitInLoops: one local Worker answers them all.
    const { body, response } = await load(path)
    assert.equal(response.status, 200, path)
    const shown = [...body.slice(body.indexOf(PAGE)).matchAll(HEADING)].map((m) => m.groups?.id)
    assert.ok(body.includes(PAGE), `${path} is empty`)
    assert.deepEqual(
      [...ids].filter((id) => !shown.includes(id)),
      [],
      `${path} misses headings`
    )
    assert.ok(
      body.match(CURRENT)?.some((link) => link.includes(`href="${path}"`)),
      `${path} is not lit in the sidebar`
    )
    for (const url of urlsIn(body, URLS)) {
      urls.add(url)
    }
  }
  for (const url of [...urls].filter((name) => name.endsWith('.css'))) {
    // biome-ignore lint/performance/noAwaitInLoops: there is one stylesheet.
    const { body } = await load(url)
    for (const font of urlsIn(body, CSS_URLS)) {
      urls.add(font)
    }
  }
  assert.ok(urls.size > pages.length)
  for (const url of urls) {
    assert.match(url, /^\/docs(?:\/|$)/u)
    // biome-ignore lint/performance/noAwaitInLoops: one local Worker answers them all.
    assert.equal((await load(url)).response.status, 200, url)
  }
})

test('an unknown page is a 404 with links', async () => {
  const { body, response } = await load('/docs/no-such-page')
  assert.equal(response.status, 404)
  assert.ok(body.includes('/docs/install'))
})

test('a page is Markdown at its .md address and for a client that asks for it', async () => {
  const asFile = await load('/docs/install.md')
  const asked = await load('/docs/install', 'text/markdown')
  for (const { body, response } of [asFile, asked]) {
    assert.equal(response.headers.get('content-type'), 'text/markdown; charset=utf-8')
    assert.equal(response.headers.get('cache-control'), 'public, max-age=3600')
    assert.match(response.headers.get('vary') ?? '', /Accept/u)
    assert.match(body, /^# Install Arakun\n/u)
  }
})

test('the changelog lists the releases, filters them, and is Markdown too', async () => {
  // GitHub answers, or the entries in src/changelog/notes.ts do. Both have this release.
  const { body } = await load('/docs/changelog')
  assert.ok(body.includes('id="v0.16.0"'))
  const { body: github } = await load('/docs/changelog?area=github')
  assert.ok(github.includes('id="nd-page"') && !github.includes('id="v0.16.1"'))
  const { body: markdown, response } = await load('/docs/changelog.md')
  assert.match(markdown, /^# Changelog\n/u)
  assert.match(markdown, /^## v0\.16\.0 \(2026-11-22\)$/mu)
  assert.equal(response.headers.get('cache-control'), 'public, max-age=300')
})

test('search finds a page and the sitemap lists them all', async () => {
  assert.ok(
    (JSON.parse(await search('worktree')) as { url: string }[]).some(({ url }) =>
      url.startsWith('/docs/')
    )
  )
  // A query in an address would end up in the Worker's logs.
  assert.equal((await load('/docs/api/search?query=worktree')).response.status, 405)
  // The text for search is cut from the page before its facts are filled, unless we help.
  const byFact = await search('ARAKUN_VERSION')
  assert.ok(byFact.includes(`ARAKUN_VERSION=v${facts.version}`))
  assert.ok(!byFact.includes('{{'))
  const sitemap = await load('/docs/sitemap.xml')
  assert.equal(sitemap.body.match(/<loc>/gu)?.length, pages.length)
})
