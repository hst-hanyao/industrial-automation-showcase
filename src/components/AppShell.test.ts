import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('../route-modules', () => ({
  lazyPages: {
    home: () => createElement('div', null, '能力图谱测试页面'),
    plc: () => createElement('div', null, 'PLC架构测试页面'),
    hmi: () => null,
    plcCase: () => null,
    motion: () => null,
    vision: () => null,
    lab: () => createElement('div', null, '实验室测试页面'),
    projects: () => createElement('div', null, '项目管理测试页面'),
    gesture: () => createElement('div', null, '手势识别测试页面'),
    cases: () => null,
    learn: () => createElement('div', null, '学习记录测试页面'),
    learnModule: () => createElement('div', null, '学习模块测试页面'),
    learnArticle: () => createElement('div', null, '学习文章测试页面'),
    electrical: () => createElement('div', null, '电气设计测试页面'),
  },
  preloadRoute: () => undefined,
}))
vi.mock('./RouteTransition', () => ({ RouteTransition: () => null }))

import { AppShell } from './AppShell'

function renderRoute(path: string) {
  vi.stubGlobal('document', { body: { dataset: {} } })
  vi.stubGlobal('window', { location: { search: '' } })
  return renderToString(createElement(MemoryRouter, { initialEntries: [path] }, createElement(AppShell)))
}

afterEach(() => vi.unstubAllGlobals())

describe('homepage layout', () => {
  it('opens on the capability map with full navigation', () => {
    const html = renderRoute('/')
    expect(html).toContain('能力图谱测试页面')
    expect(html).not.toContain('PLC架构测试页面')
    expect(html).toContain('site-header')
    expect(html).toContain('学习笔记')
    expect(html).toContain('电气设计')
    expect(html).not.toContain('电气选型')
    expect(html).toContain('回到本页顶部')
    expect(html).toContain('网站备案信息')
  })

  it('groups engineering pages before methods and notes', () => {
    const html = renderRoute('/')
    const nav = html.match(/<nav[^>]*class="primary-nav"[\s\S]*?<\/nav>/)?.[0] ?? ''
    expect(nav).toMatch(/上位机.*PLC.*机器视觉.*问题排查.*电气设计.*学习笔记/s)
    expect(nav).not.toContain('运动控制')
    expect(html).toContain('搜索笔记与案例')
    expect(renderRoute('/plc/case')).toMatch(/<a[^>]*aria-current="page"[^>]*>PLC<\/a>/)
  })

  it('keeps the separate capability map route and navigation', () => {
    const html = renderRoute('/capabilities')
    expect(html).toContain('能力图谱测试页面')
    expect(html).toContain('site-header')
    expect(html).toContain('回到本页顶部')
  })

  it('keeps full navigation on every capability route', () => {
    const routes = ['/hmi', '/plc', '/plc/case', '/motion', '/vision', '/lab', '/lab/gesture', '/lab/projects', '/cases', '/learn', '/learn/plc', '/learn/plc/example', '/electrical']
    for (const path of routes) {
      const html = renderRoute(path)
      expect(html).toContain('site-header')
      expect(html).toContain('回到本页顶部')
      expect(html).toContain('网站备案信息')
    }
  })

  it('keeps project screenshots inside the lab', () => {
    const html = renderRoute('/lab/projects')
    expect(html).toContain('项目管理测试页面')
    expect(html).toMatch(/<a[^>]*aria-current="page"[^>]*>探索实验室<\/a>/)
  })

  it('highlights the lab when viewing a gesture experiment', () => {
    const html = renderRoute('/lab/gesture')
    expect(html).toContain('手势识别测试页面')
    expect(html).toMatch(/<a[^>]*aria-current="page"[^>]*>探索实验室<\/a>/)
  })

  it('keeps the separate PLC route', () => {
    const html = renderRoute('/plc')
    expect(html).toContain('PLC架构测试页面')
    expect(html).toContain('site-header')
  })

  it('renders the new learning and electrical routes', () => {
    expect(renderRoute('/learn')).toContain('学习记录测试页面')
    expect(renderRoute('/learn/plc')).toContain('学习模块测试页面')
    expect(renderRoute('/learn/plc/example')).toContain('学习文章测试页面')
    expect(renderRoute('/electrical')).toContain('电气设计测试页面')
  })
})

describe('unknown route fallback', () => {
  it('回退到独立 404 页而不是重定向到首页', () => {
    const html = renderRoute('/does-not-exist')

    expect(html).toContain('页面不存在')
    expect(html).toContain('role="status"')
    expect(html).toContain('返回首页')
    expect(html).toContain('id="main-content"')
    expect(html).not.toContain('能力图谱测试页面')
  })
})
