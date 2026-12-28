# Instructions for coding agents

The documentation at arakun.ai/docs: Fumadocs on TanStack Start, a Cloudflare Worker,
managed with pnpm. The app is ArakunAI/arakun, and the website is a third repository.
[README.md](README.md) says where things are, how to write a page and how it is served.
Read it first.

## Skills

- `docs-page`: write or change a page.
- `docs-sync`: update the docs after an app release.

## Rules

- **Everything stays under `/docs`.** The Worker gets no other path. A file, API or font
  anywhere else goes to the website and fails there.
- **Don't change the public contract:** page URLs, heading ids, `llms.txt`,
  `llms-full.txt`, `<slug>.md` and `/docs/images/<name>`. Other systems read them.
- **Facts** (version, install URLs, privacy email) are in `src/facts.ts`. A page writes
  `{{version}}`.
- **Never describe the app from memory.** Check its repository at the version in
  `src/facts.ts`.
- **Links to the website** use the full URL. The router can't open its pages.
- **No analytics cookie without consent.** `src/lib/analytics.ts` does what the website's
  `src/analytics.ts` does: cookieless until the website's banner is accepted.
- **Never keep what a reader types in the search:** not in an address, a log or PostHog.
- Fumadocs, TanStack Start and `cf` are newer than you may know. Read their installed
  types, or their docs, before you use them.
- Write plain, short sentences. Comments say why, not what.
- Use the colors in `src/styles.css`. Look at a visible change in both themes and at a
  phone's width.
- No secrets, home folders or personal data in files or screenshots. The repository is
  public.

## Check

```sh
pnpm typecheck
pnpm check       # `pnpm fix` fixes most findings
pnpm test
pnpm build
pnpm smoke       # loads every page from the build
pnpm exec cf deploy --prebuilt --dry-run
```

Never run `cf deploy` without `--dry-run`, or change anything on Cloudflare, unless the
user asks for it.

Commit messages follow Conventional Commits: `<type>(<scope>): <what it does>`, in lower
case, with no period at the end.
