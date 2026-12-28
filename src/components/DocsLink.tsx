import { Link, useRouter } from '@tanstack/react-router'
import type { ComponentProps } from 'react'
import { site } from '#/facts'

const HREF = /^(?<path>[^?#]*)(?:\?(?<search>[^#]*))?(?:#(?<hash>.*))?$/u

/**
 * The link Fumadocs draws everything with. A docs page goes through the router. Anything
 * else is a plain link: the website is on the same domain but in another Worker, so the
 * router can't open its pages.
 */
export function DocsLink({
  href = '',
  prefetch = true,
  ...props
}: ComponentProps<'a'> & { prefetch?: boolean }) {
  const router = useRouter()
  const { path = '', search, hash } = HREF.exec(href)?.groups ?? {}
  if (path !== site.docsPath && !path.startsWith(`${site.docsPath}/`)) {
    return <a href={href} {...props} />
  }
  return (
    <Link
      hash={hash}
      preload={prefetch ? 'intent' : false}
      search={search ? router.options.parseSearch?.(search) : undefined}
      to={path}
      {...props}
    />
  )
}
