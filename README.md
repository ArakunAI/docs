# Arakun docs

The documentation of [Arakun](https://github.com/ArakunAI/arakun), at
[arakun.ai/docs](https://arakun.ai/docs). It is built with
[Fumadocs](https://fumadocs.dev) on [Astro](https://astro.build), and runs as a Cloudflare
Worker.

## Run it

You need Node 24.22 or newer and pnpm. `corepack enable` picks up the right pnpm.

```sh
pnpm install
pnpm dev          # http://localhost:3000/docs
```

| Command                   | What it does                                      |
| ------------------------- | ------------------------------------------------- |
| `pnpm dev`                | The site with live reload, in the Workers runtime |
| `pnpm typecheck`          | Makes the Worker's types, then runs TypeScript    |
| `pnpm check`              | Lint and format. `pnpm fix` fixes most findings   |
| `pnpm test`               | Unit tests, and the checks on every page          |
| `pnpm build`              | The production build                              |
| `pnpm smoke`              | Loads every page and file from the last build     |
| `pnpm exec astro preview` | Runs the last build on your machine               |

## Where things are

| Path              | What it holds                                                     |
| ----------------- | ----------------------------------------------------------------- |
| `content/docs/`   | The pages, and `meta.json` with the sidebar                       |
| `public/images/`  | The images, served at `/docs/images/`                             |
| `src/facts.ts`    | The version, install URLs and other facts pages share             |
| `src/pages/`      | The pages, search, `llms.txt`, `llms-full.txt` and the sitemap    |
| `src/worker.ts`   | The Worker: a page as Markdown for an agent, then Astro           |
| `src/changelog/`  | The releases on the changelog page                                |
| `src/components/` | What a page can show, the 404 and the "Did this page help?" block |
| `src/styles.css`  | The brand's colors and fonts, under Fumadocs' names               |
| `vite/content.ts` | Turns pages into Markdown for agents, and checks them             |
| `vite/og.ts`      | Draws the link preview cards                                      |

## Write a page

1. Add `content/docs/<slug>.mdx`. It will be at `/docs/<slug>`.

   ```mdx
   ---
   title: Read a terminal
   description: One or two sentences. Search results and link previews show them.
   ---
   ```

   `sidebarTitle` is optional: a shorter name for the sidebar.
2. Add the slug to its group in `content/docs/meta.json`. A group starts with
   `---[Icon]Name---`. The icons are listed in `src/lib/source.tsx`.
3. Link to other pages as `/docs/<slug>` or `/docs/<slug>#<heading>`. Link to the website
   with its full URL, such as `https://arakun.ai/download`.
4. Write a fact as `{{version}}`, `{{installUrl}}`, `{{installServerUrl}}` or
   `{{privacyEmail}}`. Not in the frontmatter: write it out there.

The build stops on a page that is not in the sidebar, a link to a page or heading that
does not exist, an unknown fact or component, and a screenshot with a file missing.

Don't rename a slug or a heading without a reason: the app, the website and other sites
link to them.

### Components

These need no import. Leave a blank line around Markdown inside a component.

| Component                                                      | Use it for                                                                                                                                                              |
| -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `<Callout type="info">`                                        | A note. Also `idea` (a tip), `warn`, `error` (danger) and `success`. `title` is optional                                                                                |
| `<Steps>` with `<Step>`                                        | Steps in order. Start each step with its name in bold, on its own line                                                                                                  |
| `<Tabs items={['Linux', 'macOS']}>` with `<Tab value="Linux">` | The same thing for different systems                                                                                                                                    |
| `<Cards>` with `<Card title="…" href="/docs/…">`               | Links to other pages. `icon={<Brain />}` needs an import from `lucide-react`. An agent has its logo: `icon={<AgentLogo name="codex" />}`, from `#/components/AgentLogo` |
| `<Accordions>` with `<Accordion title="…">`                    | Details few readers need                                                                                                                                                |
| `<Screenshot name="app" alt="…" />`                            | A screenshot of the app, in both themes. With `mascot`, the raccoon looks over its top edge                                                                             |
| `<kbd>`                                                        | A key                                                                                                                                                                   |

Code blocks next to each other become tabs when each has a `tab`:

````md
```sh tab="macOS and Linux"
curl -fsSL {{installUrl}} | sh
```

```powershell tab="Windows"
irm {{installUrl}}.ps1 | iex
```
````

A screenshot is six files in `public/images/`: `<name>-dark.webp` and
`<name>-light.webp` at 2876 × 1798, and copies of both that end in `-1440.webp` and
`-720.webp`, that many pixels wide.

To add a component, put it in `src/components/mdx.tsx` and give it a Markdown form in
`vite/content.ts`.

## After an app release

The docs describe one release, the `version` in `src/facts.ts`. After a release, a person
runs the `docs-sync` skill (`.claude/skills/docs-sync/SKILL.md`) with a coding agent, or
follows its steps by hand. It finds what changed in the app, updates the pages, then the
version.

## The changelog

`/docs/changelog` is `content/docs/changelog.mdx` with every release of the app under it.
Publish a release on GitHub and it shows within ten minutes. No deploy is needed.

- `src/changelog/releases.ts` asks GitHub at most once every ten minutes and remembers the
  answer. If GitHub can't be reached, the page shows the last answer, and without one, the
  releases in `src/changelog/notes.ts`. Drafts and nightlies are left out.
- What a release says comes from the top of its notes on GitHub. The app's version bump
  writes it there, in this shape (`src/changelog/entry.ts`):

  ```md
  ## Smoother drawing and a session tree

  - **Sessions:** Every session is in a tree in the sidebar.
  - **Fixes:** A long subagent list scrolls.
  ```

- To correct an entry, edit the release on GitHub, or add it to `src/changelog/notes.ts`,
  which wins.
- `src/changelog/areas.ts` puts the area names in the categories of the filter. A new name
  is under "Other" until you add it there.
- `arakun.ai/changelog` is the old address. The website redirects it here, and a link to one
  release (`#v0.51.0`) still lands on it, so keep the tag as the heading's id.

GitHub allows 60 requests an hour per address, and other Workers share ours. The Worker
secret `GITHUB_TOKEN` raises that to 5000. A token with no scopes is enough:

```sh
pnpm exec cf workers secrets update GITHUB_TOKEN --worker arakun-docs
```

## For machines

- `/docs/llms.txt` lists the pages, and `/docs/llms-full.txt` has all of them. Arakun's
  support system parses both, so their format must stay the same.
- `/docs/<slug>.md` is a page as Markdown. A request for `/docs/<slug>` with
  `Accept: text/markdown` gets the same.
- `/docs/sitemap.xml` has every page.

## How it is served

The website is another Worker, `arakun-website`. It has arakun.ai as its domain. This one,
`arakun-docs`, has the route `arakun.ai/docs*`, and a route wins over a domain. So this
Worker gets `/docs` and everything under it, and nothing else.

That is why every file must be under `/docs` too. `base` in `astro.config.ts` puts every
page, file and API of Astro under `/docs`, and the build writes them into a `docs/` folder,
because an asset is found by its full path. A file in `public/` is served at `/docs/<file>`.
`pnpm smoke` fails when a page names a file that is anywhere else.

The build makes an HTML file for every page. The changelog, the search and the files for
machines are drawn by the Worker on request. A request for a page goes to the Worker first
(`runWorkerFirst` in `cloudflare.config.ts`), so `src/worker.ts` can answer an agent that
asks for Markdown. It then serves the file.

### From page to page

Astro's router swaps the page without a full load. `src/lib/navigation.ts` makes that feel
instant. It fetches a page when the pointer rests on its link, when a finger presses it, and
when the reader gets near the link to the next page. It keeps the pages in memory for five
minutes. A visitor who asked the browser to save data only gets what they press.

Astro's own `prefetch` stays off. A page has `Vary: Accept`, for the agents that ask for
Markdown, and with it the browser can't use what Astro fetched ahead.

### What is shared with the website

The two Workers share the visitor's browser storage. The theme (`theme`) and the answer to
the cookie banner (`analytics-consent`) come from the website. There is no banner here.

### What is measured

PostHog counts visits the way the website does (`src/lib/analytics.ts`). It sets its cookie
only when the visitor accepted the website's banner. For everyone else it runs cookieless
and keeps no id in the browser. It never starts on localhost.

What a reader types in the search is not kept. The browser sends it in the body of a
request, because the Worker's logs keep one address in ten and never a body. The search
dialog has the class `ph-no-capture`, so PostHog skips it.

### Deploy

CI checks every pull request. A push to `main` deploys when the repository variable
`DEPLOY_ENABLED` is `true`. Without it, the deploy job is skipped. It runs in the GitHub
environment `production` and needs:

- the secret `CLOUDFLARE_API_TOKEN`, which can edit Workers and the routes of arakun.ai,
- the variable `CLOUDFLARE_ACCOUNT_ID`.

By hand, `pnpm run deploy` builds and deploys. `pnpm exec cf deploy --prebuilt --dry-run`
checks the last build and uploads nothing.

Search engines find new pages in the sitemap by themselves. To tell Bing and others at once,
run this in the website's repository after a deploy. This one has no tool of its own for it.

```sh
node tools/indexnow.ts --sitemap https://arakun.ai/docs/sitemap.xml
```

### Roll back

- **One bad release:** deploy an earlier commit, or pick the earlier version of
  `arakun-docs` in the Cloudflare dashboard.
- **Everything:** delete the route `arakun.ai/docs*` from the zone arakun.ai, and set
  `DEPLOY_ENABLED` to `false` so the next push does not add it again. The website's Worker
  then answers `/docs`. It has docs of its own only in versions from before they moved
  here, so deploy one of those too. A newer one answers with a 404.

## License

[AGPL-3.0](LICENSE). See [NOTICE](NOTICE) for the software it includes, and
[CONTRIBUTING.md](CONTRIBUTING.md) to help.
