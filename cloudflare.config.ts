/**
 * Arakun docs: Astro on Cloudflare Workers.
 * https://developers.cloudflare.com/cf/projects/cloudflare-config/
 */
import { defineConfig, triggers } from 'cf/config'

export default defineConfig({
  worker: {
    name: 'arakun-docs',
    compatibilityDate: '2026-11-13',
    compatibilityFlags: ['nodejs_compat'],
    entrypoint: './src/worker.ts',
    // The build makes a file for every page, and Cloudflare serves a file without running
    // the Worker. A page goes to the Worker first, so it can answer an agent that asks for
    // Markdown (src/worker.ts). The files no agent asks for stay free of it.
    assets: {
      runWorkerFirst: ['/docs', '/docs/*', '!/docs/_astro/*', '!/docs/images/*', '!/docs/og/*'],
    },
    // Only the route below serves the docs; no workers.dev address.
    workersDev: false,
    // The website's Worker has arakun.ai as its domain. A route wins over a domain, so this
    // Worker gets /docs and everything that starts with it, and the website the rest.
    // Without the route, /docs goes back to the website (see "Roll back" in README.md).
    triggers: [triggers.fetch({ pattern: 'arakun.ai/docs*', zone: 'arakun.ai' })],
    // One request in ten is logged. `cf deploy` takes a rate this file leaves out for 1 and
    // then sees a conflict with the dashboard, so each rate is set. Traces stay off.
    observability: {
      enabled: true,
      headSamplingRate: 0.1,
      logs: { headSamplingRate: 0.1 },
      traces: { enabled: false, headSamplingRate: 0.1 },
    },
  },
})
