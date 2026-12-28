const MARKDOWN_TYPES = new Set(['text/markdown', 'text/x-markdown'])
const HTML_TYPES = new Set(['text/html', 'application/xhtml+xml'])

function parseQuality(params: string[]): number {
  for (const param of params) {
    const [key, value] = param.trim().split('=')
    if (key?.toLowerCase() === 'q' && value !== undefined) {
      const parsed = Number(value)
      return Number.isFinite(parsed) ? Math.max(0, Math.min(1, parsed)) : 0
    }
  }
  return 1
}

function maxQuality(entries: [string, number][], match: (type: string) => boolean): number | null {
  let best: number | null = null
  for (const [mediaType, q] of entries) {
    if (match(mediaType)) {
      best = best === null ? q : Math.max(best, q)
    }
  }
  return best
}

/**
 * Whether an Accept header prefers Markdown over HTML, such as `text/markdown` or
 * `text/markdown, text/html;q=0.9`. An exact type counts before `text/*`, and that before
 * a full wildcard (RFC 9110). The website answers the same way.
 */
export function prefersMarkdown(accept: string | null): boolean {
  if (!accept) {
    return false
  }
  const entries: [string, number][] = []
  for (const part of accept.split(',')) {
    const [rawType, ...params] = part.trim().split(';')
    const mediaType = rawType?.trim().toLowerCase()
    if (mediaType) {
      entries.push([mediaType, parseQuality(params)])
    }
  }
  const markdown = maxQuality(entries, (type) => MARKDOWN_TYPES.has(type))
  if (markdown === null || markdown <= 0) {
    return false
  }
  const html =
    maxQuality(entries, (type) => HTML_TYPES.has(type)) ??
    maxQuality(entries, (type) => type === 'text/*') ??
    maxQuality(entries, (type) => type === '*/*') ??
    0
  return markdown >= html
}
