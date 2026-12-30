import { site } from '#/facts'

/** The mascot, dark fur on light and light fur on dark. */
export function Raccoon({ className = '' }: { className?: string }) {
  return (['dark', 'light'] as const).map((theme) => (
    <img
      alt=""
      className={`${className} ${theme === 'dark' ? 'hidden dark:block' : 'dark:hidden'}`}
      height={72}
      key={theme}
      src={`${site.docsPath}/images/raccoon-${theme}.svg`}
      width={92}
    />
  ))
}
