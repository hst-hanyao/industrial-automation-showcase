import { describe, expect, it } from 'vitest'
import { buildNoteIndex, compareNotes, getPublishedNoteCount, getPublishedNotes, searchNotes } from './catalog'
import type { NoteMeta } from './types'

function note(slug: string, date: string, extra: Partial<NoteMeta> = {}): NoteMeta {
  return {
    moduleId: 'plc',
    slug,
    title: slug,
    date,
    summary: '摘要',
    tags: ['PLC'],
    draft: false,
    filePath: `/src/content/notes/plc/${date}-${slug}.md`,
    ...extra,
  }
}

describe('note catalog', () => {
  it('按日期倒序并使用 slug 倒序作为稳定次序', () => {
    const notes = [note('a', '2026-11-25'), note('c', '2026-11-26'), note('b', '2026-11-26')]
    expect([...notes].sort(compareNotes).map(({ slug }) => slug)).toEqual(['c', 'b', 'a'])
  })

  it('拒绝同模块 slug 重复', () => {
    expect(() => buildNoteIndex([note('same', '2026-11-25'), note('same', '2026-11-26')])).toThrow('slug 重复')
  })

  it('搜索标题、摘要和标签', () => {
    const notes = [note('alpha', '2026-11-25', { title: '扫描周期', tags: ['PLC'] }), note('beta', '2026-11-26', { summary: '状态机说明' })]
    expect(searchNotes(notes, '扫描')).toHaveLength(1)
    expect(searchNotes(notes, '状态机')).toHaveLength(1)
    expect(searchNotes(notes, 'plc')).toHaveLength(2)
    expect(searchNotes(notes, '  ')).toHaveLength(2)
  })

  it('实际内容索引只发布四篇示例文章', () => {
    expect(getPublishedNoteCount()).toBe(4)
    expect(getPublishedNotes('plc')).toHaveLength(1)
    expect(getPublishedNotes('plc').some((item) => item.draft)).toBe(false)
  })
})
