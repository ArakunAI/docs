---
name: docs-page
description: Use when writing or changing a page in content/docs, its place in the sidebar (content/docs/meta.json), or a component that pages use.
---

# docs-page: write or change a page

"Write a page" in README.md has the format, the components and what the build checks. Read
it first.

## Steps

1. **Check the app.** The docs follow the README and `docs/` of ArakunAI/arakun, at the
   `version` in `src/facts.ts`:
   `gh api 'repos/ArakunAI/arakun/contents/<path>?ref=v<version>' --jq .content | base64 -d`.
   Never describe behavior from memory. If the app doesn't do or document it yet, stop and
   ask.
2. **New page or a section?** Search `content/docs/` first. A topic with a page gets a
   section there. A new page is for a topic no page covers.
3. **Write it.** Plain, short sentences, and the app's own words (environment, session,
   palette). Say what to do, then what happens. Facts are `{{version}}` and the others in
   `src/facts.ts`.
4. **Keep old links working.** Slugs and headings are addresses. If you must rename one,
   say so in the pull request.

A new component is code: add it to `src/components/mdx.tsx`, give it a Markdown form in
`vite/content.ts`, and list it in README.md. Use one from Fumadocs if it has one.

## Check

```sh
pnpm test                                    # links, facts, components, sidebar
curl -s localhost:3000/docs/<slug>.md        # what agents read, with pnpm dev running
```

Look at the page in both themes and at 390 pixels wide. The commit is
`docs(<slug>): <what changed>`.
