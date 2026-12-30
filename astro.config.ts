import cloudflare from '@astrojs/cloudflare'
import fumadocs from '@fumadocs/astro'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'astro/config'
import { site } from './src/facts.ts'
import { docs } from './vite/docs.ts'
import { ogCards } from './vite/og.ts'
import { facts } from './vite/satteri-facts.ts'

export default defineConfig({
  site: site.url,
  // The Worker only gets requests under /docs. With a base, every page, file and API of
  // Astro is under it, and the adapter writes the files into a docs/ folder.
  base: site.docsPath,
  // /docs/install, never /docs/install/: the addresses other systems link to.
  trailingSlash: 'never',
  build: { format: 'file' },
  // Pages are built ahead. The changelog and the files for machines render on request.
  // Without these two, the adapter binds Cloudflare Images and a KV namespace for sessions.
  // The pages have no image to resize, and nothing keeps a session.
  adapter: cloudflare({ imageService: 'passthrough' }),
  session: false,
  // src/lib/navigation.ts fetches pages ahead, and says why Astro's own way can't.
  prefetch: false,
  // Astro refuses a POST of text without an Origin header, to protect forms. The only POST
  // here is the search, which changes nothing and reads no cookie.
  security: { checkOrigin: false },
  integrations: [
    fumadocs({
      components: './src/components/mdx.tsx',
      // First, so every other plugin sees the page with its facts filled in.
      mdastPlugins: (plugins) => [facts, ...plugins],
      // vite/docs.ts makes the Markdown for agents. A second copy would only add weight.
      includeProcessedMarkdown: false,
    }),
  ],
  vite: {
    plugins: [docs(), tailwindcss(), ogCards()],
    // The integration asks for this too, but the adapter only passes on what is written
    // here. Without it, the dev server loads the package twice and finds no page.
    optimizeDeps: { exclude: ['@fumadocs/astro'] },
  },
})
