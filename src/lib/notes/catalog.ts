import type { NoteMeta, NoteModuleId, NoteNeighbors } from './types'

const metadataModules = import.meta.glob<NoteMeta>('/src/content/notes/**/*.md', {
  query: '?note-meta',
  import: 'default',
  eager: true,
})

type NoteBodyLoader = () => Promise<string>

const bodyLoaders = import.meta.glob('/src/content/notes/**/*.md', {
  query: '?note-body',
  import: 'default',
}) as Record<string, NoteBodyLoader>

export function compareNotes(left: NoteMeta, right: NoteMeta): number {
  if (left.date !== right.date) return left.date < right.date ? 1 : -1
  if (left.slug === right.slug) return 0
  return left.slug < right.slug ? 1 : -1
}

export function buildNoteIndex(notes: readonly NoteMeta[]): readonly NoteMeta[] {
  const slugs = new Set<string>()
  for (const note of notes) {
    const key = `${note.moduleId}/${note.slug}`
    if (slugs.has(key)) throw new Error(`学习笔记 slug 重复：${key}`)
    slugs.add(key)
  }
  return [...notes].sort(compareNotes)
}

export const noteIndex = buildNoteIndex(Object.values(metadataModules))

export function getPublishedNotes(moduleId?: NoteModuleId): readonly NoteMeta[] {
  return noteIndex.filter((note) => !note.draft && (!moduleId || note.moduleId === moduleId))
}

export function getPublishedNoteCount(moduleId?: NoteModuleId): number {
  return getPublishedNotes(moduleId).length
}

export function searchNotes(notes: readonly NoteMeta[], query: string): readonly NoteMeta[] {
  const normalizedQuery = query.trim().toLocaleLowerCase()
  if (!normalizedQuery) return notes
  return notes.filter((note) => [note.title, note.summary, ...note.tags]
    .join(' ')
    .toLocaleLowerCase()
    .includes(normalizedQuery))
}

export function getPublishedNote(moduleId: NoteModuleId, slug: string): NoteMeta | undefined {
  return getPublishedNotes(moduleId).find((note) => note.slug === slug)
}

export function getNoteNeighbors(note: NoteMeta): NoteNeighbors {
  const notes = getPublishedNotes(note.moduleId)
  const index = notes.findIndex((candidate) => candidate.slug === note.slug)
  if (index < 0) return {}
  return {
    ...(index > 0 ? { previous: notes[index - 1] } : {}),
    ...(index + 1 < notes.length ? { next: notes[index + 1] } : {}),
  }
}

export async function loadNoteBody(note: NoteMeta): Promise<string> {
  const load = bodyLoaders[note.filePath]
  if (!load) throw new Error(`找不到学习笔记正文：${note.filePath}`)
  return await load()
}
