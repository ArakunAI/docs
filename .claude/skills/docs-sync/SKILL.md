---
name: docs-sync
description: Use after an Arakun release, or when a command, flag, shortcut or setting of the app changed and the docs must follow, or when the docs are reported out of date.
---

# docs-sync: bring the docs to an app release

This is how the docs follow the app. Nothing does it on its own: a person starts it after
each release and reads the result. The docs describe the release in `version`
(`src/facts.ts`).

## Steps

1. **What changed in the app**, from that version to the new one:

   ```sh
   gh api repos/ArakunAI/arakun/compare/v<old>...v<new> --jq '.files[].filename' |
     grep -E '^(README\.md|docs/|release-notes/|src/(keymap|control)\.rs)'
   gh release view v<new> --repo ArakunAI/arakun
   ```

   Read the changed README sections and docs, and the release notes. The comparison lists
   at most 300 files. For a longer one, compare the releases in between one by one.
2. **Find the pages for each change:** `grep -rln '<command, flag, setting or word>'
   content/docs/`. Often it is `the-arakun-command.mdx` for a command,
   `keyboard-shortcuts.mdx` for a shortcut, `install.mdx` for an install step, and an
   agent's own page for an agent. A renamed word changes everywhere.
3. **Update each page** with the `docs-page` skill. Remove a feature that is gone, and
   leave no note about it. A new feature with no page gets a page in its group.
4. **Screenshots:** replace one that shows something that changed.
5. **The changelog** shows the release by itself. Look for a new area name under "Other" at
   `/docs/changelog?area=other`, and add it to `src/changelog/areas.ts`.
6. **The version:** set `version` in `src/facts.ts`. Do it last, so the docs never claim a
   release they don't describe.
7. **Check:** `pnpm check`, `pnpm test`, `pnpm build` and `pnpm smoke`.

The website has a version of its own, in its own repository. Don't change it from here.

The pull request is `docs: update the docs for v<new>`. It lists each change in the app
with the page that covers it, and anything left for later.
