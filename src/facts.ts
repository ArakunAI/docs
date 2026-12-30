/**
 * The facts the pages share. A page writes `{{version}}` and gets the value from here;
 * the build fails on a name that is not in this list.
 */
export const facts = {
  /** The Arakun release these docs describe. Change it with the docs-sync skill. */
  version: '0.52.0',
  installUrl: 'https://arakun.ai/install',
  /** arakun-server alone, for Linux machines with no display. */
  installServerUrl: 'https://arakun.ai/install-server',
  privacyEmail: 'privacy@arakun.ai',
} as const

const FACT = /\{\{\s*(?<name>\w+)\s*\}\}/gu

/** The value of a fact. Throws on a name that is not in the list. */
export function factOf(name: string): string {
  if (!Object.hasOwn(facts, name)) {
    throw new Error(
      `{{${name}}} is not a fact. Use one of: ${Object.keys(facts).join(', ')} (src/facts.ts)`
    )
  }
  return facts[name as keyof typeof facts]
}

/** A text with every `{{name}}` in it filled in. */
export const fill = (text: string) => text.replace(FACT, (_, name: string) => factOf(name))

/** Where the site lives and what it links to. */
export const site = {
  name: 'Arakun',
  url: 'https://arakun.ai',
  /** Every page, file and API of this Worker is under this path. */
  docsPath: '/docs',
  docsUrl: 'https://arakun.ai/docs',
  githubUrl: 'https://github.com/ArakunAI/arakun',
} as const
