import { it, expect } from 'vitest'
import { permittedLoop, withoutLoopReferences } from '../../scripts/showcase-policy'

it('restricts video permissions to the hero files and their exact manifest strings', () => {
  const url = 'media/showcase/wafer-loop.mp4'
  expect(permittedLoop('public/' + url)).toBe(true)
  expect(permittedLoop('dist/media/showcase/wafer-loop.webm')).toBe(true)
  for (const file of ['public/waferplt/' + url, 'public/media/showcase/other.mp4', 'dist/media/wafer-loop.mp4']) {
    expect(permittedLoop(file)).toBe(false)
  }
  const value = JSON.stringify(url)
  expect(withoutLoopReferences('dist/assets/Home.js', value)).toBe('')
  expect(withoutLoopReferences('dist/assets/Home.js', '`' + url + '`')).toBe('')
  expect(withoutLoopReferences('dist/assets/Home.js', '`other/' + url + '`')).toContain('.mp4')
  expect(withoutLoopReferences('dist/waferplt/index.html', value)).toBe(value)
  expect(withoutLoopReferences('dist/assets/Home.js', '"https://example.test/' + url + '"')).toContain('.mp4')
})
