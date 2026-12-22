export function isSafeGoogleMapsUrl(raw: string | undefined | null): boolean {
  if (!raw) return false
  const trimmed = raw.trim()
  if (!trimmed) return false
  try {
    const url = new URL(trimmed)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return false
    const host = url.hostname.replace(/^www\./, '').toLowerCase()
    return (
      host === 'maps.google.com' ||
      host === 'maps.app.goo.gl' ||
      host === 'goo.gl' ||
      (host === 'google.com' && url.pathname.startsWith('/maps'))
    )
  } catch {
    return false
  }
}

export function getGoogleMapsHref(mapsUrl?: string | null, address?: string | null): string | null {
  if (isSafeGoogleMapsUrl(mapsUrl)) {
    return mapsUrl!.trim()
  }
  const query = address?.trim()
  if (query) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`
  }
  return null
}
