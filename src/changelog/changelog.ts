import { site } from '../facts.ts'
import type { CategoryId } from './areas.ts'
import { categoryOf } from './areas.ts'
import type { Entry } from './entry.ts'
import { entryFrom } from './entry.ts'
import { notes } from './notes.ts'

/** What the changelog does with the releases. Plain functions, so the tests can run them. */

export interface Release {
  /** What changed, written for people who use the app. Null when nobody wrote it. */
  note: Entry | null
  prerelease: boolean
  /** The ISO date GitHub published it. Null only for an entry in notes.ts with no date. */
  publishedAt: string | null
  tag: string
  /** The release on GitHub. */
  url: string
}

/** The part of GitHub's answer this uses. */
export interface GitHubRelease {
  body: string | null
  draft: boolean
  html_url: string
  prerelease: boolean
  published_at: string | null
  tag_name: string
}

/** Nightly builds are tagged like `0.7.1-nightly.202611200109`, and say nothing a reader needs. */
const NIGHTLY = /-nightly\./u
const LEADING_V = /^v/iu
const DAY = 24 * 60 * 60 * 1000

export const fromGitHub = (list: GitHubRelease[]): Release[] =>
  list
    .filter((release) => !(release.draft || NIGHTLY.test(release.tag_name)))
    .map((release) => ({
      tag: release.tag_name,
      publishedAt: release.published_at,
      url: release.html_url,
      prerelease: release.prerelease,
      note: entryFrom(release.body ?? ''),
    }))

/** What there is to show when GitHub has never answered: the releases in notes.ts. */
export const fallback = (): Release[] =>
  Object.entries(notes).map(([tag, note]) => ({
    tag,
    publishedAt: note.publishedAt ?? null,
    url: `${site.githubUrl}/releases/tag/${tag}`,
    prerelease: false,
    note,
  }))

/** An entry in notes.ts wins over the one on GitHub. */
export const withHandNotes = (release: Release): Release =>
  notes[release.tag] ? { ...release, note: notes[release.tag] } : release

export const versionOf = (tag: string) => tag.replace(LEADING_V, '')

export interface Week {
  releases: Release[]
  /** Monday of the week, as `YYYY-MM-DD` in UTC; empty for releases without a date. */
  start: string
}

/** Monday of the week `iso` falls in, in UTC, as `YYYY-MM-DD`. */
export function weekOf(iso: string): string {
  const date = new Date(iso)
  // getUTCDay: Sunday is 0. Monday starts the week.
  const sinceMonday = (date.getUTCDay() + 6) % 7
  const midnight = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
  return new Date(midnight - sinceMonday * DAY).toISOString().slice(0, 10)
}

/** The releases by week, in the order they come in: newest first. */
export function byWeek(releases: Release[]): Week[] {
  const weeks: Week[] = []
  for (const release of releases) {
    const start = release.publishedAt ? weekOf(release.publishedAt) : ''
    const last = weeks.at(-1)
    if (last?.start === start) {
      last.releases.push(release)
    } else {
      weeks.push({ start, releases: [release] })
    }
  }
  return weeks
}

/** The releases with changes in one category, each cut down to those changes. */
export function filterReleases(releases: Release[], category: CategoryId): Release[] {
  return releases.flatMap((release) => {
    const changes = release.note?.changes.filter(([area]) => categoryOf(area) === category)
    return release.note && changes?.length
      ? [{ ...release, note: { ...release.note, changes } }]
      : []
  })
}

/** How many changes each category has, for the counts on the filter. */
export function countByCategory(releases: Release[]): Map<CategoryId, number> {
  const counts = new Map<CategoryId, number>()
  for (const release of releases) {
    for (const [area] of release.note?.changes ?? []) {
      const category = categoryOf(area)
      counts.set(category, (counts.get(category) ?? 0) + 1)
    }
  }
  return counts
}

function releaseMarkdown({ note, publishedAt, tag, url }: Release): string {
  const date = publishedAt ? ` (${publishedAt.slice(0, 10)})` : ''
  const title = note ? `**${note.title}**\n\n` : ''
  const changes = note
    ? note.changes.map(([area, change]) => `- **${area}:** ${change}`).join('\n')
    : 'This release has no written notes.'
  return `## ${tag}${date}\n\n${title}${changes}\n\nGitHub: ${url}`
}

/** The whole changelog as Markdown, for agents: the page's own text, then every release. */
export const changelogMarkdown = (page: string, releases: Release[]) =>
  `${page.trimEnd()}\n\n${releases.map(releaseMarkdown).join('\n\n')}\n`
