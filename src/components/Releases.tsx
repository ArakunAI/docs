import type { TOCItemType } from 'fumadocs-core/toc'
import { Heading } from 'fumadocs-ui/components/heading'
import type { CategoryId } from '#/changelog/areas'
import { categories } from '#/changelog/areas'
import type { Release, Week } from '#/changelog/changelog'
import { byWeek, countByCategory, filterReleases, versionOf } from '#/changelog/changelog'
import { site } from '#/facts'
import { docPath } from '#/lib/paths'

const day = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' })
const shortDay = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})

const CHANGELOG = docPath('changelog')

const weekId = ({ start }: Week) => (start ? `week-${start}` : 'earlier')
const weekLabel = ({ start }: Week) =>
  start ? `Week of ${shortDay.format(new Date(start))}` : 'Earlier'

const weeksOf = (releases: Release[], area?: CategoryId) =>
  byWeek(area ? filterReleases(releases, area) : releases)

/** The weeks and their releases, for "On this page". */
export const releasesToc = (releases: Release[], area?: CategoryId): TOCItemType[] =>
  weeksOf(releases, area).flatMap((week) => [
    { title: weekLabel(week), url: `#${weekId(week)}`, depth: 2 },
    ...week.releases.map(({ tag }) => ({ title: tag, url: `#${tag}`, depth: 3 })),
  ])

/**
 * Links, not buttons: each one is the address of the filtered page, so it works without
 * JavaScript and can be shared. An area without changes is left out.
 */
function AreaFilter({ releases, area }: { releases: Release[]; area?: CategoryId }) {
  const counts = countByCategory(releases)
  const chips = categories.filter(({ id }) => counts.has(id))
  return (
    <nav aria-label="Filter by area" className="area-filter not-prose">
      <a aria-current={area ? undefined : 'page'} className="area-chip" href={CHANGELOG}>
        All
      </a>
      {chips.map(({ id, label }) => (
        <a
          aria-current={area === id ? 'page' : undefined}
          className="area-chip"
          href={`${CHANGELOG}?area=${id}`}
          key={id}
        >
          {label} <span className="count">{counts.get(id)}</span>
        </a>
      ))}
    </nav>
  )
}

function ReleaseEntry({ release }: { release: Release }) {
  const { note, prerelease, publishedAt, tag, url } = release
  return (
    <article className="release">
      {/* The tag is the address: links to a release end in #v0.51.0. */}
      <Heading as="h3" id={tag}>
        <span className="release-tag">{tag}</span>
        {note ? ` ${note.title}` : null}
      </Heading>
      <p className="release-meta not-prose">
        {publishedAt ? (
          <time dateTime={publishedAt}>{day.format(new Date(publishedAt))}</time>
        ) : null}
        {prerelease ? <span>Pre-release</span> : null}
        <a className="release-link" href={url}>
          View on GitHub
        </a>
        <a
          className="release-link"
          href={`${site.url}/contact?topic=bug&version=${versionOf(tag)}`}
        >
          Report a bug
        </a>
      </p>
      {note ? (
        <ul>
          {note.changes.map(([area, change], i) => (
            // An entry may name an area twice.
            // biome-ignore lint/suspicious/noArrayIndexKey: the list never changes order.
            <li key={`${i}-${area}`}>
              <strong>{area}:</strong> {change}
            </li>
          ))}
        </ul>
      ) : (
        <p>This release has no written notes. GitHub lists its changes.</p>
      )}
    </article>
  )
}

/** Every release, newest first, by week. */
export function Releases({ releases, area }: { releases: Release[]; area?: CategoryId }) {
  return (
    <>
      <AreaFilter area={area} releases={releases} />
      {weeksOf(releases, area).map((week) => (
        <section key={week.start}>
          <Heading as="h2" id={weekId(week)}>
            {weekLabel(week)}
          </Heading>
          {week.releases.map((release) => (
            <ReleaseEntry key={release.tag} release={release} />
          ))}
        </section>
      ))}
    </>
  )
}
