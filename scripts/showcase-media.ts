import { existsSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import type { Plugin } from 'vite'

const files = ['wafer.webp', 'cleanroom.webp', 'workstation.webp', 'cabinet.webp',
  'waferplt.webp', 'stretch-bender.webp', 'wafer-loop.webm', 'wafer-loop.mp4']

export function showcaseMedia(): Plugin {
  const id = 'virtual:showcase-media'
  const dir = resolve('public/media/showcase')
  return {
    name: 'showcase-media',
    resolveId(source) { if (source === id) return '\0' + id },
    load(source) {
      if (source !== '\0' + id) return
      const available = files.filter(file => {
        const path = resolve(dir, file)
        return existsSync(path) && statSync(path).isFile() && statSync(path).size > 0
      }).map(file => 'media/showcase/' + file)
      return 'export default ' + JSON.stringify(available)
    },
    configureServer(server) {
      server.watcher.add(dir)
      server.watcher.on('all', (_, file) => {
        if (!files.some(name => resolve(dir, name) === resolve(file))) return
        const mod = server.moduleGraph.getModuleById('\0' + id)
        if (mod) server.moduleGraph.invalidateModule(mod)
        server.ws.send({ type: 'full-reload' })
      })
    },
  }
}
