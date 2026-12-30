import type {
  TransitionBeforePreparationEvent,
  TransitionBeforeSwapEvent,
} from 'astro:transitions/client'
import { createPageStore } from './page-store'
import { inDocs } from './paths'

/**
 * What makes going from page to page smooth, on top of Astro's router.
 *
 * Astro has a prefetch of its own. It is off in astro.config.ts, because the router never
 * got to use what it fetched: the two ask with a different `Accept` header, and a page says
 * `Vary: Accept` (src/worker.ts), so the browser asked for every page twice.
 */

const HOVER_DELAY = 65
const FADE = 160
const FILE = /\.\w+$/u
const root = document.documentElement

/** The page as HTML, or undefined when the router has to find out what the address is. */
const fetchPage = createPageStore(async (address) => {
  const response = await fetch(address)
  const isPage = response.headers.get('content-type')?.startsWith('text/html')
  return response.ok && !response.redirected && isPage ? response.text() : undefined
})

const addressOf = ({ pathname, search }: URL | Location | HTMLAnchorElement) => pathname + search

const linkAt = (target: EventTarget | null) =>
  target instanceof Element ? target.closest('a') : null

/** Gets a page before the reader asks for it. */
function prefetch(link: HTMLAnchorElement) {
  if (
    link.origin === location.origin &&
    inDocs(link.pathname) &&
    !FILE.test(link.pathname) &&
    addressOf(link) !== addressOf(location)
  ) {
    fetchPage(addressOf(link))
  }
}

/** Only some browsers tell. A reader who saves data gets a page when they press its link. */
const savesData = () =>
  (navigator as { connection?: { saveData?: boolean } | null }).connection?.saveData === true

// A link the pointer or the keyboard rests on. Passing over the sidebar fetches nothing.
let resting: ReturnType<typeof setTimeout> | undefined
function onRest({ target }: Event) {
  clearTimeout(resting)
  const link = linkAt(target)
  if (link && !savesData()) {
    resting = setTimeout(prefetch, HOVER_DELAY, link)
  }
}
document.addEventListener('pointerover', onRest, { passive: true })
document.addEventListener('focusin', onRest)

// The press comes about 100 ms before the click. It is the only sign on a touch screen.
document.addEventListener(
  'pointerdown',
  ({ target }) => {
    const link = linkAt(target)
    if (link) {
      prefetch(link)
    }
  },
  { passive: true }
)

// The next page, once the reader gets near the link to it at the end of this one.
const nearEnd = new IntersectionObserver(
  (entries) => {
    for (const { isIntersecting, target } of entries) {
      if (isIntersecting && target instanceof HTMLAnchorElement && !savesData()) {
        nearEnd.unobserve(target)
        prefetch(target)
      }
    }
  },
  { rootMargin: '400px' }
)
document.addEventListener('astro:page-load', () => {
  nearEnd.disconnect()
  const next = document.querySelector('.page-nav > a:last-child')
  if (next) {
    nearEnd.observe(next)
  }
})

/** The fetched page, or undefined when it needs more than the router's plain swap. */
function parsePage(html: string) {
  const page = new DOMParser().parseFromString(html, 'text/html')
  const isReady = [...page.querySelectorAll('link[rel="stylesheet"]')].every((sheet) =>
    document.querySelector(`link[rel="stylesheet"][href="${sheet.getAttribute('href')}"]`)
  )
  if (!(isReady && page.querySelector('[name="astro-view-transitions-enabled"]'))) {
    return
  }
  // The parser runs without scripts, so it reads what is in a <noscript> as elements.
  for (const element of page.querySelectorAll('noscript')) {
    element.remove()
  }
  return page
}

document.addEventListener('astro:before-preparation', (event: TransitionBeforePreparationEvent) => {
  if (!inDocs(event.to.pathname)) {
    // The website is another Worker. This makes the browser open its page the plain way.
    event.preventDefault()
    return
  }
  if (event.formData) {
    return
  }
  const load = event.loader
  event.loader = async () => {
    // A thin line at the top (src/styles.css), only seen when this takes a while.
    root.dataset.loading = ''
    try {
      const html = await fetchPage(addressOf(event.to))
      // The page being left too, so going back to it is instant. After the new page: on a
      // slow connection the two would share the line.
      if (!savesData()) {
        fetchPage(addressOf(event.from))
      }
      const page = html === undefined ? undefined : parsePage(html)
      if (page) {
        event.newDocument = page
      } else if (!event.signal.aborted) {
        await load()
      }
    } finally {
      // A newer navigation has its own line.
      if (!event.signal.aborted) {
        delete root.dataset.loading
      }
    }
  }
})

document.addEventListener('astro:before-swap', (event: TransitionBeforeSwapEvent) => {
  // The router gives the focus back to the link that was clicked. The links to the next
  // page stay in place at the end of the page, so the browser scrolled down to them, away
  // from the new title. The focus goes to the new page instead. A link in the sidebar
  // keeps it: the sidebar has its own scroll, and a keyboard goes on from there.
  const { activeElement } = document
  const leavesPage =
    activeElement instanceof HTMLElement && activeElement.closest('#nd-page') !== null
  if (leavesPage) {
    activeElement.blur()
  }
  const showPage = () => {
    const page = document.querySelector<HTMLElement>('#nd-page')
    if (leavesPage && !event.to.hash) {
      page?.setAttribute('tabindex', '-1')
      page?.focus({ preventScroll: true })
    }
    // Not when going back or forward: there a reader expects the page as they left it.
    const isStill = matchMedia('(prefers-reduced-motion: reduce)').matches
    if (event.navigationType !== 'traverse' && !isStill) {
      page?.animate({ opacity: [0, 1] }, { duration: FADE, easing: 'ease-out' })
    }
  }
  document.addEventListener('astro:after-swap', showPage, { once: true })
})

// A link to a heading of the same page scrolls there, so a reader sees where they go. The
// swap to another page takes this style away, and there the page opens at the heading.
// Capture: the router's own listener scrolls, so this one has to be first.
document.addEventListener(
  'click',
  ({ target }) => {
    const link = linkAt(target)
    if (link?.hash && addressOf(link) === addressOf(location)) {
      root.style.scrollBehavior = 'smooth'
    }
  },
  { capture: true }
)
