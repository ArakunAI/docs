const MAX_AGE = 5 * 60 * 1000

/**
 * Keeps the pages a reader fetched, by address, so each one is asked for once. A page is
 * asked for again after five minutes, and at once when it could not be loaded.
 */
export function createPageStore(
  load: (address: string) => Promise<string | undefined>,
  now: () => number = Date.now
) {
  const pages = new Map<string, { at: number; html: Promise<string | undefined> }>()
  return (address: string): Promise<string | undefined> => {
    const known = pages.get(address)
    if (known && now() - known.at < MAX_AGE) {
      return known.html
    }
    const page = {
      at: now(),
      html: load(address)
        .catch(() => undefined)
        .then((html) => {
          if (html === undefined && pages.get(address) === page) {
            pages.delete(address)
          }
          return html
        }),
    }
    pages.set(address, page)
    return page.html
  }
}
