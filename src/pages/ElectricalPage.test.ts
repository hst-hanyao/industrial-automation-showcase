import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { expect, it, vi } from 'vitest'
import ElectricalPage from './ElectricalPage'

vi.mock('../features/motion/useScrollChoreography', () => ({ useScrollChoreography: () => {} }))

it('opens with the nine design sheets before the three wiring examples and review checklist', () => {
  const html = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(ElectricalPage)))
  expect(html).toMatch(/<h1[^>]*>电气设计<\/h1>/)
  expect(html).not.toContain('选型')
  expect(html).toContain('wiring-traceability.pdf')
  expect(html).toContain('脱敏 PDF（12 页）')
  const [gallery, trace] = html.split('id="wiring-trace"')
  expect(gallery?.match(/<img /g)).toHaveLength(9)
  expect(trace?.match(/<img /g)).toHaveLength(3)
  expect(trace).toMatch(/W-001.*W-002.*W-003.*电气制图与审查要点/s)
})
