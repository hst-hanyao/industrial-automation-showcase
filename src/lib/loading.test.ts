import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { trackLoading } from './loading'

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('window', globalThis)
  vi.stubGlobal('document', { documentElement: { dataset: {} } })
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it('keeps fast downloads free of loading flashes', async () => {
  expect(await trackLoading(Promise.resolve('ok'))).toBe('ok')
  vi.advanceTimersByTime(500)
  expect(document.documentElement.dataset.loading).toBeUndefined()
})

it('keeps the effect through concurrent loads and clears it on failure', async () => {
  const first = trackLoading(new Promise<void>(resolve => setTimeout(resolve, 500)))
  const last = trackLoading(new Promise<void>((_, reject) => setTimeout(() => reject(new Error('offline')), 900)))
  vi.advanceTimersByTime(200)
  expect(document.documentElement.dataset.loading).toBeUndefined()
  vi.advanceTimersByTime(300)
  await first
  expect(document.documentElement.dataset.loading).toBe('true')
  vi.advanceTimersByTime(400)
  await expect(last).rejects.toThrow('offline')
  expect(document.documentElement.dataset.loading).toBeUndefined()
})
