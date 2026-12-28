import { site } from '#/facts'

const WIDTH = 2876
const HEIGHT = 1798
const SMALLER = [720, 1440]

/**
 * A screenshot of the app in both themes: public/docs/images/<name>-dark.webp and
 * <name>-light.webp, each with a 720 and a 1440 pixel copy. The browser loads only the one
 * that shows, since a lazy image that is hidden is never fetched.
 */
export function Screenshot({ alt, name }: { alt: string; name: string }) {
  return (['dark', 'light'] as const).map((theme) => {
    const file = `${site.docsPath}/images/${name}-${theme}`
    return (
      <img
        alt={alt}
        className={`screenshot ${theme === 'dark' ? 'hidden dark:block' : 'dark:hidden'}`}
        height={HEIGHT}
        key={theme}
        loading="lazy"
        sizes="(max-width: 900px) 100vw, 860px"
        src={`${file}-1440.webp`}
        srcSet={[
          ...SMALLER.map((width) => `${file}-${width}.webp ${width}w`),
          `${file}.webp ${WIDTH}w`,
        ].join(', ')}
        width={WIDTH}
      />
    )
  })
}
