import { site } from '#/facts'
import { Raccoon } from './Raccoon'

const WIDTH = 2876
const HEIGHT = 1798
const SMALLER = [720, 1440]

/**
 * A screenshot of the app in both themes: public/images/<name>-dark.webp and
 * <name>-light.webp, each with a 720 and a 1440 pixel copy. The browser loads only the one
 * that shows, since a lazy image that is hidden is never fetched. With `mascot`, the raccoon
 * looks over its top edge, the way it sits on the composer in the app.
 */
interface ScreenshotProps {
  alt: string
  mascot?: boolean
  name: string
}

export function Screenshot({ alt, mascot = false, name }: ScreenshotProps) {
  const images = (['dark', 'light'] as const).map((theme) => {
    const file = `${site.docsPath}/images/${name}-${theme}`
    return (
      <img
        alt={alt}
        className={`screenshot ${theme === 'dark' ? 'hidden dark:block' : 'dark:hidden'}`}
        height={HEIGHT}
        key={theme}
        loading="lazy"
        sizes="(max-width: 900px) 100vw, 1110px"
        src={`${file}-1440.webp`}
        srcSet={[
          ...SMALLER.map((width) => `${file}-${width}.webp ${width}w`),
          `${file}.webp ${WIDTH}w`,
        ].join(', ')}
        width={WIDTH}
      />
    )
  })
  return mascot ? (
    <div className="mascot-shot">
      <Raccoon className="mascot" />
      {images}
    </div>
  ) : (
    images
  )
}
