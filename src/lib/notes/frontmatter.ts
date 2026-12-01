import { parseDocument } from 'yaml'
import { isNoteModuleId, type NoteMeta, type NoteModuleId, type ParsedNote } from './types.ts'

const filenamePattern = /^(\d{4}-\d{2}-\d{2})-([a-z0-9]+(?:-[a-z0-9]+)*)\.md$/
const datePattern = /^\d{4}-\d{2}-\d{2}$/

function invalid(filePath: string, reason: string): never {
  throw new Error(`学习笔记 ${filePath}：${reason}`)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function requiredString(data: Record<string, unknown>, key: string, filePath: string): string {
  const value = data[key]
  if (typeof value !== 'string' || value.trim() === '') {
    return invalid(filePath, `${key} 必须是非空字符串`)
  }
  return value.trim()
}

function isValidDate(value: string): boolean {
  if (!datePattern.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  if (year === undefined || month === undefined || day === undefined) return false
  const date = new Date(Date.UTC(year, month - 1, day))
  return date.getUTCFullYear() === year
    && date.getUTCMonth() === month - 1
    && date.getUTCDate() === day
}

function parseFilename(filePath: string): { date: string; slug: string } {
  const filename = filePath.replaceAll('\\', '/').split('/').at(-1) ?? ''
  const match = filenamePattern.exec(filename)
  if (!match) {
    return invalid(filePath, '文件名必须符合 YYYY-MM-DD-[a-z0-9-]+.md，且 slug 使用英文小写')
  }
  const date = match[1]
  if (!date) return invalid(filePath, '无法解析文件名中的日期')
  return { date, slug: filename.slice(0, -3) }
}

function parseModuleId(filePath: string): NoteModuleId {
  const parts = filePath.replaceAll('\\', '/').split('/')
  const moduleIndex = parts.lastIndexOf('notes')
  const moduleId = moduleIndex >= 0 ? parts[moduleIndex + 1] : undefined
  if (!moduleId || !isNoteModuleId(moduleId)) return invalid(filePath, '笔记必须位于 notes/{hmi,plc,motion,vision}/ 目录')
  return moduleId
}

export function parseNoteMarkdown(source: string, filePath: string): ParsedNote {
  const normalizedPath = filePath.replaceAll('\\', '/')
  const frontmatter = /^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(source)
  if (!frontmatter) return invalid(normalizedPath, '缺少以 --- 包围的 YAML frontmatter')

  const yamlText = frontmatter[1]
  if (yamlText === undefined) return invalid(normalizedPath, 'frontmatter 为空')
  const document = parseDocument(yamlText, { prettyErrors: true })
  if (document.errors.length > 0) {
    return invalid(normalizedPath, `YAML 解析失败：${document.errors[0]?.message ?? '未知错误'}`)
  }

  const data: unknown = document.toJS({ maxAliasCount: 100 })
  if (!isRecord(data)) return invalid(normalizedPath, 'frontmatter 顶层必须是对象')

  const filename = parseFilename(normalizedPath)
  const date = requiredString(data, 'date', normalizedPath)
  if (!isValidDate(date)) return invalid(normalizedPath, 'date 必须是有效的 YYYY-MM-DD 日期')
  if (date !== filename.date) return invalid(normalizedPath, 'frontmatter date 必须与文件名日期一致')

  const rawTags = data.tags ?? []
  if (!Array.isArray(rawTags) || rawTags.some((tag) => typeof tag !== 'string' || tag.trim() === '')) {
    return invalid(normalizedPath, 'tags 必须是字符串数组')
  }
  const tags = rawTags.map((tag) => (tag as string).trim())

  const draft = data.draft ?? false
  if (typeof draft !== 'boolean') return invalid(normalizedPath, 'draft 必须是布尔值')

  let relatedSkill: string | undefined
  if (data.relatedSkill !== undefined && data.relatedSkill !== null && data.relatedSkill !== '') {
    relatedSkill = requiredString(data, 'relatedSkill', normalizedPath)
  }

  const meta: NoteMeta = {
    moduleId: parseModuleId(normalizedPath),
    slug: filename.slug,
    title: requiredString(data, 'title', normalizedPath),
    date,
    summary: requiredString(data, 'summary', normalizedPath),
    tags,
    ...(relatedSkill ? { relatedSkill } : {}),
    draft,
    filePath: normalizedPath,
  }

  return {
    meta,
    body: source.slice(frontmatter[0].length).replace(/^\r?\n/, ''),
  }
}
