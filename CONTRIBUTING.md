# Contributing to the Arakun docs

Issues and pull requests are welcome. A wrong or missing sentence is a good reason for one.

- **Something in the docs is wrong?** Fix it here. The [README](README.md) says how to run
  the site and write a page.
- **The app is wrong?** Report it in
  [ArakunAI/arakun](https://github.com/ArakunAI/arakun/issues/new/choose).
- **A security problem?** Don't open a public issue. Follow the app's
  [security policy](https://github.com/ArakunAI/arakun/security/policy).

## Before you push

```sh
pnpm typecheck
pnpm check
pnpm test
pnpm build
pnpm smoke
```

## Rules

- Write plain, short sentences. Describe what the app does today, not what is planned.
- Comments in code say why, not what.
- Keep dependencies few. No GPL, LGPL or AGPL packages.
- One fix or feature per pull request. Titles follow
  [Conventional Commits](https://www.conventionalcommits.org/), such as
  `docs(install): say which glibc Linux needs`.
- For a visible change, add screenshots in both themes. Leave out real accounts, tokens,
  email addresses and home folders.
- Coding agents are welcome. You are still responsible for the change: read it and run the
  checks.

By contributing you agree that your work is released under the [AGPL-3.0](LICENSE).
