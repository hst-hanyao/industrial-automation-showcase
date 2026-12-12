import { describe, expect, it } from 'vitest'
import { isShowcaseRoute, showcaseRoutePaths } from './routes'

describe('route manifest', () => {
  it('contains the homepage, capability map, four capabilities, PLC case, cases, learning, and electrical routes', () => {
    expect(showcaseRoutePaths).toEqual([
      '/',
      '/capabilities',
      '/hmi',
      '/plc',
      '/plc/case',
      '/motion',
      '/vision',
      '/vision/gesture',
      '/lab',
      '/lab/gesture',
      '/lab/projects',
      '/cases',
      '/learn',
      '/electrical',
    ])
  })

  it('rejects routes outside the agreed site map', () => {
    expect(isShowcaseRoute('/motion')).toBe(true)
    expect(isShowcaseRoute('/cases')).toBe(true)
    expect(isShowcaseRoute('/learn')).toBe(true)
    expect(isShowcaseRoute('/electrical')).toBe(true)
    expect(isShowcaseRoute('/learn/plc')).toBe(false)
    expect(isShowcaseRoute('/unknown')).toBe(false)
  })
})
