import { describe, expect, it } from 'vitest'
import { resolveNotesImageUrl } from './media'

describe('resolveNotesImageUrl', () => {
  it('按入口脚本位置解析站点根目录图片', () => {
    expect(resolveNotesImageUrl('/images/notes/a.png', './', 'https://example.com/repo/assets/entry.js', 'https://example.com/repo/'))
      .toBe('https://example.com/repo/images/notes/a.png')
    expect(resolveNotesImageUrl('/images/notes/a.png', './', 'https://example.com/repo/capability-map/assets/entry.js', 'https://example.com/repo/capability-map/'))
      .toBe('https://example.com/repo/images/notes/a.png')
    expect(resolveNotesImageUrl('/images/notes/a.png', './', 'https://example.com/src/showcase-entry.tsx', 'https://example.com/'))
      .toBe('https://example.com/images/notes/a.png')
  })

  it('保留外部图片与相对路径', () => {
    expect(resolveNotesImageUrl('https://example.com/a.png', './', 'https://example.com/assets/entry.js'))
      .toBe('https://example.com/a.png')
    expect(resolveNotesImageUrl('../a.png', './', 'https://example.com/assets/entry.js'))
      .toBe('../a.png')
  })

  it('没有入口脚本时回退到 base', () => {
    expect(resolveNotesImageUrl('/images/notes/a.png', '/repo/')).toBe('/repo/images/notes/a.png')
  })
})
