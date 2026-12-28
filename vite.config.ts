import { cloudflare } from '@cloudflare/vite-plugin'
import tailwindcss from '@tailwindcss/vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import { fumadocsMdx } from 'fumadocs-mdx/vite'
import { defineConfig } from 'vite'
import { docs } from './vite/docs.ts'
import { ogCards } from './vite/og.ts'

export default defineConfig({
  resolve: { tsconfigPaths: true },
  // The Worker only gets requests under /docs, and an asset is found by its full path. So
  // the files must sit in docs/ too; `base` would change the URLs and not the folder.
  build: { assetsDir: 'docs/assets' },
  plugins: [
    cloudflare({ viteEnvironment: { name: 'ssr' } }),
    docs(),
    fumadocsMdx(),
    tailwindcss(),
    // The default, /_serverFn, would go to the website's Worker.
    tanstackStart({ serverFns: { base: '/docs/_serverFn' } }),
    viteReact(),
    ogCards(),
  ],
})
