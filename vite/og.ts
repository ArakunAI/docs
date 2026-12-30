import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { renderAsync } from '@resvg/resvg-js'
import satori from 'satori'
import type { Plugin } from 'vite'
import { site } from '../src/facts.ts'
import type { Group, Page } from './content.ts'
import { readContent, readContentOnce } from './content.ts'
import type { Node, Row } from './og-kit.ts'
import { color, el, H, img, listScene, W } from './og-kit.ts'

/**
 * Draws a link preview card for every page: into the files of the build as /docs/og/<slug>.png,
 * and on request in dev. The title and description are on the left; the right shows the
 * page in its group, or all the groups for the docs home.
 */

const MAX_ROWS = 7
const LINE_LENGTH = 120
// The dev server takes /docs off the address before a plugin sees it.
const OG_URL = /^(?:\/docs)?\/og\/(?<slug>[a-z0-9-]+)\.png$/u
// A sentence ends at . ! or ? before a space, so "claude.ai" stays whole.
const SENTENCE_END = /(?<=[.!?])\s+/u

const require = createRequire(import.meta.url)
const fontFile = (pkg: string, file: string) =>
  readFile(join(dirname(require.resolve(`${pkg}/package.json`)), 'files', file))

interface Assets {
  fonts: Parameters<typeof satori>[1]['fonts']
  /** The mascot as a data URL. Its viewBox is 184 × 144. */
  raccoon: string
}

async function loadAssets(root: string): Promise<Assets> {
  // Satori reads static WOFF faces, not the variable WOFF2 the site uses.
  const [regular, semibold, mono, raccoon] = await Promise.all([
    fontFile('@fontsource/geist', 'geist-latin-400-normal.woff'),
    fontFile('@fontsource/geist', 'geist-latin-600-normal.woff'),
    fontFile('@fontsource/geist-mono', 'geist-mono-latin-400-normal.woff'),
    readFile(join(root, 'assets/raccoon-paper.svg')),
  ])
  return {
    fonts: [
      { name: 'Geist', data: regular, weight: 400, style: 'normal' },
      { name: 'Geist', data: semibold, weight: 600, style: 'normal' },
      { name: 'Geist Mono', data: mono, weight: 400, style: 'normal' },
    ],
    raccoon: `data:image/svg+xml;base64,${raccoon.toString('base64')}`,
  }
}

function titleSize(title: string) {
  if (title.length <= 16) {
    return 76
  }
  return title.length <= 36 ? 60 : 52
}

/** The line under the title. A long one ends at its last whole sentence that fits. */
export function cardLine(line: string) {
  if (line.length <= LINE_LENGTH) {
    return line
  }
  let fit = ''
  for (const sentence of line.split(SENTENCE_END)) {
    const next = fit ? `${fit} ${sentence}` : sentence
    if (next.length > LINE_LENGTH) {
      break
    }
    fit = next
  }
  // One long sentence: the card's clamp cuts it.
  return fit || line
}

/** The pages around this one, itself lit. A long group shows only the part it is in. */
function rowsOf(group: Group, page: Page): Row[] {
  const at = group.pages.indexOf(page)
  const start = Math.min(Math.max(0, at - 2), Math.max(0, group.pages.length - MAX_ROWS))
  return group.pages
    .slice(start, start + MAX_ROWS)
    .map(({ slug, title }) => ({ text: title, on: slug === page.slug }))
}

function label(parts: string[], raccoon: string): Node {
  const separator = el('span', { color: color.lineStrong }, '/')
  return el(
    'div',
    {
      position: 'absolute',
      left: 72,
      top: 58,
      display: 'flex',
      alignItems: 'center',
      gap: 14,
      fontFamily: 'Geist Mono',
      fontSize: 20,
      letterSpacing: 1.6,
      textTransform: 'uppercase',
    },
    [
      img(raccoon, { width: 41, height: 32, marginRight: 4 }),
      ...parts.flatMap((part, i) => [
        ...(i > 0 ? [separator] : []),
        el('span', { color: i === 0 ? color.faint : color.muted }, part),
      ]),
    ]
  )
}

function layout(page: Page, groups: Group[], raccoon: string): Node {
  const isHome = page.slug === 'index'
  const group = groups.find(({ pages }) => pages.includes(page)) as Group
  const scene = isHome
    ? listScene(
        'Docs',
        groups
          .slice(0, MAX_ROWS)
          .map((g, i) => ({ text: g.title, note: String(g.pages.length), on: i === 0 })),
        raccoon
      )
    : listScene(group.title, rowsOf(group, page), raccoon)
  const size = titleSize(page.title)
  const title = {
    fontSize: size,
    fontWeight: 600,
    letterSpacing: -0.04 * size,
    lineHeight: 1.02,
    color: color.text,
  }
  const line = {
    fontSize: 28,
    lineHeight: 1.3,
    letterSpacing: -0.28,
    color: color.muted,
    lineClamp: 3,
  }
  return el(
    'div',
    {
      width: W,
      height: H,
      display: 'flex',
      position: 'relative',
      background: color.ground,
      fontFamily: 'Geist',
    },
    [
      scene,
      label([site.name, 'Docs', ...(isHome ? [] : [group.title])], raccoon),
      el(
        'div',
        {
          position: 'absolute',
          left: 72,
          bottom: 72,
          width: 520,
          display: 'flex',
          flexDirection: 'column',
          gap: 23,
        },
        [el('div', title, page.title), el('div', line, cardLine(page.description))]
      ),
    ]
  )
}

async function draw(page: Page, groups: Group[], { fonts, raccoon }: Assets) {
  // Satori's types want a ReactNode; a plain { type, props } tree is what it walks.
  const svg = await satori(layout(page, groups, raccoon) as never, { width: W, height: H, fonts })
  // On other threads, so the cards are drawn a few at a time.
  const image = await renderAsync(svg, {
    fitTo: { mode: 'width', value: W },
    font: { loadSystemFonts: false },
  })
  return image.asPng()
}

export function ogCards(): Plugin {
  let root = process.cwd()
  return {
    name: 'arakun:og-cards',
    configResolved(config) {
      ;({ root } = config)
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const slug = OG_URL.exec(req.url?.split('?')[0] ?? '')?.groups?.slug
        if (!slug) {
          return next()
        }
        try {
          const groups = await readContent(root)
          const page = groups.flatMap(({ pages }) => pages).find((p) => p.slug === slug)
          if (!page) {
            return next()
          }
          res.setHeader('Content-Type', 'image/png')
          res.setHeader('Cache-Control', 'no-store')
          res.end(await draw(page, groups, await loadAssets(root)))
        } catch (error) {
          next(error)
        }
      })
    },
    async generateBundle() {
      if (this.environment.name !== 'client') {
        return
      }
      const [groups, assets] = await Promise.all([readContentOnce(root), loadAssets(root)])
      await Promise.all(
        groups
          .flatMap(({ pages }) => pages)
          .map(async (page) =>
            this.emitFile({
              type: 'asset',
              fileName: `og/${page.slug}.png`,
              source: await draw(page, groups, assets),
            })
          )
      )
    },
  }
}
