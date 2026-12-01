const notesImagePrefix = '/images/notes/'

export function resolveNotesImageUrl(
  source: string,
  baseUrl: string,
  moduleScriptUrl?: string,
  pageUrl?: string,
): string {
  if (!source.startsWith(notesImagePrefix)) return source
  const relativePath = source.slice(1)

  if (moduleScriptUrl) {
    try {
      const scriptUrl = new URL(moduleScriptUrl)
      if (scriptUrl.pathname.includes('/assets/')) {
        const entryDirectory = new URL('../', scriptUrl)
        const pagePath = pageUrl ? new URL(pageUrl).pathname : ''
        const nestedEntry = /\/capability-map\/(?:index\.html)?$/.test(pagePath)
        return new URL(`${nestedEntry ? '../' : ''}${relativePath}`, entryDirectory).href
      }
      if (pageUrl) return new URL(`/${relativePath}`, new URL(pageUrl).origin).href
    } catch {
      // Fall through to the configured base when the entry URL is unavailable.
    }
  }

  return `${baseUrl}${relativePath}`
}

export function getNotesImageUrl(source: string): string {
  const moduleScript = typeof document === 'undefined'
    ? undefined
    : Array.from(document.scripts).find((script) => script.type === 'module' && script.src)?.src
  const pageUrl = typeof document === 'undefined' ? undefined : document.baseURI
  return resolveNotesImageUrl(source, import.meta.env.BASE_URL, moduleScript, pageUrl)
}
