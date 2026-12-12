/** Shared static files live one level above the compatibility entry. */
export function siteAsset(
  path: string,
  pathname = typeof window === 'undefined' ? '' : window.location.pathname,
  base = import.meta.env.BASE_URL,
) {
  const nested = base === './' && /\/capability-map\/(?:index\.html)?$/.test(pathname)
  return (nested ? '../' : base) + path
}

export function getMediaUrl(file: string): string {
  return siteAsset('media/' + file)
}
