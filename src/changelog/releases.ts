import { env } from 'cloudflare:workers'
import { site } from '../facts.ts'
import type { GitHubRelease, Release } from './changelog.ts'
import { fallback, fromGitHub, withHandNotes } from './changelog.ts'

/**
 * The changelog's data: the app's releases, read from GitHub. Only the server may import it.
 *
 * Publishing a release on GitHub is all it takes. This asks GitHub at most once every ten
 * minutes and remembers the answer, so a new release shows up without a deploy. If GitHub
 * can't be reached, the last answer is served for as long as it is known, and after that
 * the releases in notes.ts.
 */

const FRESH_FOR = 10 * 60 * 1000
const STALE_FOR = 7 * 24 * 60 * 60
const PER_PAGE = 100
// Room for a thousand releases, and an end if GitHub keeps sending full pages.
const MAX_PAGES = 10

const api = `${site.githubUrl.replace('https://github.com/', 'https://api.github.com/repos/')}/releases`

interface Answer {
  at: number
  releases: Release[]
}

// One copy per running Worker instance.
let remembered: Answer | undefined

/**
 * Cloudflare's cache, shared by every instance in a data center. In a local run it may
 * store nothing, and `remembered` does the work.
 */
// The page's DOM types do not know Workers' `caches.default`.
const edgeCache = () => (caches as unknown as { default: Cache }).default
// Change the version when the shape of a Release changes, so an old answer is never read.
const cacheKey = 'https://changelog.arakun.internal/v1'

async function readShared(): Promise<Answer | undefined> {
  try {
    const hit = await edgeCache().match(cacheKey)
    return hit ? await hit.json() : undefined
  } catch {
    return undefined
  }
}

async function writeShared(answer: Answer) {
  try {
    await edgeCache().put(
      cacheKey,
      Response.json(answer, { headers: { 'cache-control': `public, max-age=${STALE_FOR}` } })
    )
  } catch {
    // No cache here. The copy in memory still works.
  }
}

async function askGitHub(): Promise<Release[]> {
  const headers: Record<string, string> = {
    accept: 'application/vnd.github+json',
    'user-agent': 'arakun-docs',
    'x-github-api-version': '2022-11-28',
  }
  // Optional. GitHub allows 60 requests an hour per address without a token, and other
  // Workers share ours; with one, 5000.
  const token = (env as { GITHUB_TOKEN?: string }).GITHUB_TOKEN
  if (token) {
    headers.authorization = `Bearer ${token}`
  }
  const list: GitHubRelease[] = []
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    // biome-ignore lint/performance/noAwaitInLoops: only a full page says there is a next one.
    const response = await fetch(`${api}?per_page=${PER_PAGE}&page=${page}`, {
      headers,
      signal: AbortSignal.timeout(5000),
    })
    if (!response.ok) {
      throw new Error(`GitHub answered ${response.status}`)
    }
    const found = (await response.json()) as GitHubRelease[]
    list.push(...found)
    if (found.length < PER_PAGE) {
      break
    }
  }
  return fromGitHub(list)
}

async function readReleases(): Promise<Release[]> {
  const now = Date.now()
  if (remembered && now - remembered.at < FRESH_FOR) {
    return remembered.releases
  }
  const cached = await readShared()
  if (cached && now - cached.at < FRESH_FOR) {
    remembered = cached
    return cached.releases
  }
  try {
    const releases = await askGitHub()
    remembered = { at: now, releases }
    await writeShared(remembered)
    return releases
  } catch (error) {
    console.warn('Could not read the releases from GitHub.', error)
    const last = remembered ?? cached
    // Ask again in a minute, so an outage does not mean a GitHub call per reader.
    remembered = { at: now - FRESH_FOR + 60_000, releases: last?.releases ?? fallback() }
    return remembered.releases
  }
}

/**
 * Every release but the nightlies, newest first. The hand-written entries go on here and not
 * when GitHub answers: the cache may be older than the deploy that added one.
 */
export const listReleases = async (): Promise<Release[]> =>
  (await readReleases()).map(withHandNotes)
