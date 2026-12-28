import type { SortedResult } from 'fumadocs-core/search'
import { experimental_useSearch as useSearch } from 'fumadocs-core/search/client'
import type { SharedProps } from 'fumadocs-ui/components/dialog/search'
import {
  SearchDialog as Dialog,
  SearchDialogClose,
  SearchDialogContent,
  SearchDialogHeader,
  SearchDialogIcon,
  SearchDialogInput,
  SearchDialogList,
  SearchDialogOverlay,
} from 'fumadocs-ui/components/dialog/search'
import { site } from '#/facts'

const answers = new Map<string, SortedResult[]>()

/**
 * What a reader types is not kept. Fumadocs' own dialog puts it in the address of the
 * request, and the Worker's logs keep addresses. They don't keep a body.
 */
async function search(query: string): Promise<SortedResult[]> {
  const known = answers.get(query)
  if (known) {
    return known
  }
  const response = await fetch(`${site.docsPath}/api/search`, { method: 'POST', body: query })
  if (!response.ok) {
    throw new Error(`Search answered ${response.status}`)
  }
  const found = (await response.json()) as SortedResult[]
  answers.set(query, found)
  return found
}

/** Fumadocs' search dialog. PostHog skips everything inside `ph-no-capture`. */
export function SearchDialog(props: SharedProps) {
  return (
    <Dialog {...useSearch(search)} {...props}>
      <SearchDialogOverlay className="ph-no-capture" />
      <SearchDialogContent className="ph-no-capture">
        <SearchDialogHeader>
          <SearchDialogIcon />
          <SearchDialogInput />
          <SearchDialogClose />
        </SearchDialogHeader>
        <SearchDialogList />
      </SearchDialogContent>
    </Dialog>
  )
}
