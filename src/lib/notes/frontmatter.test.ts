import { describe, expect, it } from 'vitest'
import { parseNoteMarkdown } from './frontmatter'

const filePath = '/src/content/notes/plc/2026-11-25-scan-cycle.md'

function source(frontmatter: string, body = '正文'): string {
  return `---\n${frontmatter}\n---\n${body}`
}

const valid = 'title: PLC 扫描周期\ndate: 2026-11-25\nsummary: 扫描周期说明\ntags: [PLC, 扫描周期]\ndraft: false'

describe('parseNoteMarkdown', () => {
  it('兼容行内数组、引号和块标量', () => {
    const parsed = parseNoteMarkdown(source(`${valid}\nrelatedSkill: "任务与扫描周期"`, '第一行\n第二行'), filePath)
    expect(parsed.meta).toMatchObject({
      moduleId: 'plc',
      slug: '2026-11-25-scan-cycle',
      title: 'PLC 扫描周期',
      tags: ['PLC', '扫描周期'],
      relatedSkill: '任务与扫描周期',
      draft: false,
    })
    expect(parsed.body).toBe('第一行\n第二行')
  })

  it('兼容块式数组和可选字段缺省', () => {
    const parsed = parseNoteMarkdown(source('title: 标题\ndate: 2026-11-25\nsummary: 摘要\ntags:\n  - A\n  - "B"\nrelatedSkill: >-\n  任务与\n  扫描周期'), filePath)
    expect(parsed.meta.tags).toEqual(['A', 'B'])
    expect(parsed.meta.relatedSkill).toBe('任务与 扫描周期')
    expect(parsed.meta.draft).toBe(false)
  })

  it('拒绝缺少必填字段', () => {
    expect(() => parseNoteMarkdown(source('title: 标题\ndate: 2026-11-25'), filePath)).toThrow('summary')
  })

  it('拒绝无效日期和文件名日期不一致', () => {
    expect(() => parseNoteMarkdown(source(valid.replace('2026-11-25', '2026-02-30')), filePath)).toThrow('有效')
    expect(() => parseNoteMarkdown(source(valid.replace('2026-11-25', '2026-11-24')), filePath)).toThrow('文件名日期')
  })

  it('拒绝不规范文件名', () => {
    expect(() => parseNoteMarkdown(source(valid), '/src/content/notes/plc/scan-cycle.md')).toThrow('文件名')
  })

  it('YAML 错误包含文件名和原因', () => {
    expect(() => parseNoteMarkdown(source(`${valid}\ntags: [PLC`), filePath)).toThrow(`${filePath}：YAML 解析失败`)
  })

  it('拒绝非布尔 draft 和非字符串数组', () => {
    expect(() => parseNoteMarkdown(source(valid.replace('draft: false', 'draft: "false"')), filePath)).toThrow('draft')
    expect(() => parseNoteMarkdown(source(valid.replace('tags: [PLC, 扫描周期]', 'tags: PLC')), filePath)).toThrow('tags')
  })
})
