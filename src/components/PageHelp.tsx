import { buttonVariants } from 'fumadocs-ui/components/ui/button'
import { site } from '#/facts'

const button = buttonVariants({ variant: 'secondary', className: 'px-3 py-2' })

/** How a reader reports a mistake or reaches a person. Both pages are on the website. */
export function PageHelp({ path }: { path: string }) {
  return (
    <section aria-labelledby="page-help" className="page-help not-prose">
      <div>
        <h2 className="font-medium" id="page-help">
          Did this page help?
        </h2>
        <p className="text-fd-muted-foreground text-sm">
          Tell us about a mistake on this page, or ask for help with Arakun.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <a className={button} href={`${site.url}/contact?topic=docs&page=${path}`}>
          Something wrong on this page
        </a>
        <a className={button} href={`${site.url}/help`}>
          Get help
        </a>
      </div>
    </section>
  )
}
