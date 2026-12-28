const ACCENTS = /[\u0300-\u036f]/gu
const NOT_WORD = /[^a-z0-9]+/gu
const EDGE_DASHES = /^-+|-+$/gu

/**
 * A heading's id. People link to these from the app, the website and elsewhere, so the
 * rule must not change: Fumadocs' own slugs differ for "Settings › General".
 */
export const slugify = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFKD')
    .replace(ACCENTS, '')
    .replace(NOT_WORD, '-')
    .replace(EDGE_DASHES, '')

/** Makes ids for one page. The second heading with the same text gets `-2`, the third `-3`. */
export function headingIds() {
  const seen = new Map<string, number>()
  return (text: string) => {
    const base = slugify(text) || 'section'
    const count = (seen.get(base) ?? 0) + 1
    seen.set(base, count)
    return count === 1 ? base : `${base}-${count}`
  }
}
