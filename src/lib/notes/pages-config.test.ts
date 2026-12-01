import fs from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parseDocument } from 'yaml'
import { parseNoteMarkdown } from './frontmatter'
import { noteModules } from './types'

interface PagesField {
  name: string
  type: string
  required?: boolean
  list?: boolean
}

interface PagesCollection {
  name: string
  type: string
  path: string
  filename: { template: string; field: string }
  fields: PagesField[]
}

function readConfig(): { media: { input: string; output: string }; content: PagesCollection[]; settings: { content: { merge: boolean } } } {
  const source = fs.readFileSync(new URL('../../../.pages.yml', import.meta.url), 'utf8')
  return parseDocument(source)?.toJS() as {
    media: { input: string; output: string }
    content: PagesCollection[]
    settings: { content: { merge: boolean } }
  }
}

describe('Pages CMS configuration contract', () => {
  const config = readConfig()

  it('declares the four note modules and the shared media directory', () => {
    expect(config.content.map((collection) => collection.name)).toEqual(noteModules.map((module) => module.id))
    expect(config.media).toEqual({ input: 'public/images/notes', output: '/images/notes' })
    expect(config.settings.content.merge).toBe(true)
  })

  it('keeps every collection compatible with the note parser', () => {
    for (const collection of config.content) {
      expect(collection.type).toBe('collection')
      expect(collection.path).toBe(`src/content/notes/${collection.name}`)
      expect(collection.filename).toEqual({ template: '{fields.date}-{primary}.md', field: 'create' })
      expect(collection.fields.map((field) => field.name)).toEqual([
        'title', 'date', 'summary', 'tags', 'relatedSkill', 'draft', 'body',
      ])
      expect(collection.fields.find((field) => field.name === 'tags')).toMatchObject({ type: 'string', list: true })
      expect(collection.fields.find((field) => field.name === 'draft')).toMatchObject({ type: 'boolean' })
      expect(collection.fields.filter((field) => field.required).map((field) => field.name)).toEqual(['title', 'date', 'summary', 'body'])
    }
  })

  it('parses the documented CMS list serialization and filename contract', () => {
    const collection = config.content.find((item) => item.name === 'plc')
    const filePath = `/${collection?.path}/2026-12-01-scan-cycle.md`
    const parsed = parseNoteMarkdown(`---
title: 'PLC: "扫描周期" # 示例'
date: 2026-12-01
summary: >-
  CMS 保存格式
  兼容性验证
tags: [PLC, 扫描周期]
relatedSkill: 任务与扫描周期
draft: false
---
正文`, filePath)
    expect(parsed.meta).toMatchObject({ moduleId: 'plc', slug: '2026-12-01-scan-cycle', tags: ['PLC', '扫描周期'] })
    expect(parsed.body).toBe('正文')
  })
})
