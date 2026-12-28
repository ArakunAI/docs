import { relative, sep } from 'node:path'
import type { Plugin } from 'vite'
import { CONTENT_DIR, readContent, readContentOnce } from './content.ts'

const ID = 'virtual:docs/markdown'
const RESOLVED = `\0${ID}`

/**
 * Gives the server every page as Markdown (`virtual:docs/markdown`) and runs the checks of
 * vite/content.ts. A broken page stops a build; the dev server only says what is wrong, so
 * you can link to a page before you write it.
 */
export function docs(): Plugin {
  let root = process.cwd()
  return {
    name: 'arakun:docs',
    configResolved(config) {
      ;({ root } = config)
    },
    async buildStart() {
      if (this.environment.mode === 'build') {
        await readContentOnce(root)
      }
    },
    configureServer(server) {
      const check = () =>
        readContent(root).catch((error: Error) => server.config.logger.error(error.message))
      check()
      server.watcher.on('all', (_, file) => {
        if (!relative(root, file).split(sep).join('/').startsWith(`${CONTENT_DIR}/`)) {
          return
        }
        for (const environment of Object.values(server.environments)) {
          const module = environment.moduleGraph.getModuleById(RESOLVED)
          if (module) {
            environment.moduleGraph.invalidateModule(module)
          }
        }
        check()
      })
    },
    resolveId: (id) => (id === ID ? RESOLVED : undefined),
    async load(id) {
      if (id !== RESOLVED) {
        return
      }
      const read = this.environment.mode === 'build' ? readContentOnce : readContent
      return `export const groups = ${JSON.stringify(await read(root))}`
    },
  }
}
