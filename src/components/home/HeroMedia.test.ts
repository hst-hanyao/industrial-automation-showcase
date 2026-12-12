import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import { HeroMedia } from './HeroMedia'

vi.mock('virtual:showcase-media', () => ({ default: ['media/showcase/wafer.webp'] }))
vi.mock('../../features/motion/useMotionMode', () => ({ useMotionMode: () => 'full' }))

it('uses the static wafer image with pausable lighting effects', () => {
  const html = renderToStaticMarkup(createElement(HeroMedia))
  expect(html).toMatch(/<img [^>]*wafer\.webp/)
  expect(html).toMatch(/fetchpriority="high"/i)
  expect(html).toContain('暂停首屏动效')
  expect(html).not.toMatch(/<video|<source|\.(mp4|webm)/)
})
