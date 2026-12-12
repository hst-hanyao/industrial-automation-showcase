import { describe, expect, it } from 'vitest'
import { siteAsset } from './media'

describe('static files at both entry points', () => {
  it.each(['/portfolio/', '/portfolio/capability-map/', '/portfolio/capability-map/index.html'])(
    'keeps files and 3D links below the same site root from %s', (path) => {
      for (const file of ['media/hmi-dashboard.png', 'waferplt/', 'stretch-bender/', 'electrical/traceability/terminal.png']) {
        const entry = new URL(path, 'https://example.test')
        expect(new URL(siteAsset(file, path, './'), entry).pathname).toBe('/portfolio/' + file)
        expect(siteAsset(file, path, '/')).toBe('/' + file)
      }
    },
  )
})
