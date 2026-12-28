/**
 * What a link preview card is built from: the node helper satori walks, the brand's colors
 * and the pieces of a card. The website's cards use the same ones, so the docs' cards look
 * like the rest of arakun.ai.
 */

export const W = 1200
export const H = 630

export interface Node {
  props: Record<string, unknown>
  type: string
}

export const el = (
  type: string,
  style: Record<string, unknown>,
  children?: unknown,
  props: Record<string, unknown> = {}
): Node => ({ type, props: { style, children, ...props } })

// Dark only: a link preview can't follow light or dark mode.
export const color = {
  ground: '#0b0b0b',
  lineStrong: '#2b2b2b',
  text: '#f2f2f2',
  muted: '#a3a3a3',
  faint: '#737373',
  amber: '#ffb547',
  amberWash: 'rgba(255, 181, 71, 0.08)',
  amberEdge: 'rgba(255, 181, 71, 0.35)',
}

/** Where the art sits: the right part of the card, beside the title. */
const stage = { left: 640, top: 150, width: 500 }

const svgUrl = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`

export const img = (src: string, style: Record<string, unknown>) =>
  el('img', style, undefined, { src, width: style.width, height: style.height })

/** Dots that fade out toward the edges. An SVG, since satori does not repeat CSS backgrounds. */
const dots = svgUrl(
  `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="${H}"><defs><pattern id="d" width="28" height="28" patternUnits="userSpaceOnUse"><circle cx="14" cy="14" r="1.5" fill="${color.lineStrong}"/></pattern><radialGradient id="f" cx="0.5" cy="0.5" r="0.62"><stop offset="0.35" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><radialGradient id="g" cx="0.5" cy="0.55" r="0.5"><stop offset="0" stop-color="${color.amber}" stop-opacity="0.09"/><stop offset="1" stop-color="${color.amber}" stop-opacity="0"/></radialGradient><mask id="m"><rect width="100%" height="100%" fill="url(#f)"/></mask></defs><rect width="100%" height="100%" fill="url(#g)"/><rect width="100%" height="100%" fill="url(#d)" mask="url(#m)"/></svg>`
)

/** A pool of amber light, so the lit row glows into the dots around the panel. */
function glow(x: number, y: number, radius: number) {
  const size = radius * 2
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><defs><radialGradient id="g"><stop offset="0" stop-color="${color.amber}" stop-opacity="0.16"/><stop offset="0.45" stop-color="${color.amber}" stop-opacity="0.053"/><stop offset="1" stop-color="${color.amber}" stop-opacity="0"/></radialGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`
  return img(svgUrl(svg), {
    position: 'absolute',
    left: x - radius,
    top: y - radius,
    width: size,
    height: size,
  })
}

const dot = (on: boolean) =>
  el('div', {
    width: 8,
    height: 8,
    flexShrink: 0,
    borderRadius: 4,
    background: on ? color.amber : color.lineStrong,
    boxShadow: on ? '0 0 12px rgba(255, 181, 71, 0.6)' : 'none',
  })

export interface Row {
  note?: string
  on: boolean
  text: string
}

function row({ text, note, on }: Row) {
  const noteStyle = {
    flexShrink: 0,
    fontFamily: 'Geist Mono',
    fontSize: 15,
    color: on ? color.amber : color.faint,
  }
  return el(
    'div',
    {
      display: 'flex',
      alignItems: 'center',
      gap: 14,
      padding: '10px 14px',
      borderRadius: 8,
      background: on ? color.amberWash : 'transparent',
      border: `1px solid ${on ? color.amberEdge : 'transparent'}`,
    },
    [
      dot(on),
      el(
        'div',
        {
          flexGrow: 1,
          flexShrink: 1,
          fontSize: 20,
          fontWeight: on ? 600 : 400,
          color: on ? color.text : color.muted,
          lineClamp: 1,
        },
        text
      ),
      ...(note ? [el('div', noteStyle, note)] : []),
    ]
  )
}

/** A titled list on the right of the card, the raccoon looking over its top edge. */
export function listScene(title: string, rows: Row[], raccoon: string): Node {
  const { left, top, width } = stage
  const lit = Math.max(
    0,
    rows.findIndex((r) => r.on)
  )
  const heading = {
    marginLeft: 8,
    fontFamily: 'Geist Mono',
    fontSize: 15,
    letterSpacing: 1.8,
    textTransform: 'uppercase',
    color: color.amber,
  }
  const panel = {
    position: 'absolute',
    left,
    top,
    width,
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
    padding: '20px 14px 14px',
    // Satori sizes boxes content-box; without this the panel draws too wide.
    boxSizing: 'border-box',
    background: color.ground,
    border: `2px solid ${color.amber}`,
    borderRadius: 14,
    boxShadow: '0 0 48px rgba(255, 181, 71, 0.18)',
  }
  return el(
    'div',
    { position: 'absolute', left: 0, top: 0, width: W, height: H, display: 'flex' },
    [
      img(dots, { position: 'absolute', left: 560, top: 0, width: 640, height: H }),
      img(raccoon, {
        position: 'absolute',
        left: left + width - 190,
        top: top - 112,
        width: 166,
        height: 130,
      }),
      glow(left + 140, top + 80 + lit * 50, 240),
      el('div', panel, [
        el('div', heading, title),
        el('div', { display: 'flex', flexDirection: 'column', gap: 4 }, rows.map(row)),
      ]),
    ]
  )
}
