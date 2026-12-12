// Count only requested views, not hover prefetches. Short loads never show a progress effect.
let pending = 0
let timer: number | undefined

export function trackLoading<T>(task: Promise<T>): Promise<T> {
  if (typeof document === 'undefined') return task
  if (++pending === 1) {
    timer = window.setTimeout(() => {
      document.documentElement.dataset.loading = 'true'
    }, 240)
  }
  return task.finally(() => {
    if (--pending === 0) {
      window.clearTimeout(timer)
      delete document.documentElement.dataset.loading
    }
  })
}
