import fs from 'node:fs/promises'
import path from 'node:path'
import type { Plugin } from 'vite'
import { parseNoteMarkdown } from '../src/lib/notes/frontmatter.ts'

function isNotesFile(id: string, root: string): boolean {
  const file = id.split('?')[0]
  if (!file) return false
  const relative = path.relative(path.resolve(root, 'src/content/notes'), file)
  return relative !== '' && !relative.startsWith('..') && !path.isAbsolute(relative) && /\.md$/i.test(file)
}

async function readNote(id: string, root: string) {
  const file = id.split('?')[0]
  if (!file) throw new Error(`无法解析学习笔记路径：${id}`)
  const [source, metadata] = await Promise.all([
    fs.readFile(file, 'utf8'),
    fs.realpath(file).catch(() => file),
  ])
  const relativePath = metadata.replaceAll('\\', '/')
  const rootPath = path.resolve(root).replaceAll('\\', '/')
  const filePath = relativePath.startsWith(`${rootPath}/`)
    ? relativePath.slice(rootPath.length + 1)
    : path.relative(root, file).replaceAll('\\', '/')
  return parseNoteMarkdown(source, `/${filePath}`)
}

export function notesPlugin(): Plugin {
  let root = process.cwd()
  return {
    name: 'learning-notes',
    enforce: 'pre',
    configResolved(config) {
      root = config.root
    },
    async load(id) {
      if (!isNotesFile(id, root)) return undefined
      const query = id.split('?')[1]
      if (query !== 'note-meta' && query !== 'note-body') return undefined
      const { meta, body } = await readNote(id, root)
      if (query === 'note-meta') return `export default ${JSON.stringify(meta)}`
      return `export default ${JSON.stringify(meta.draft ? '' : body)}`
    },
    handleHotUpdate(context) {
      if (!isNotesFile(context.file, root)) return undefined
      context.server.ws.send({ type: 'full-reload' })
      return []
    },
  }
}
