export type ParsedMusicLink =
  | { provider: 'spotify'; embedUrl: string; openUrl: string; label: string }
  | { provider: 'youtube'; embedUrl: string; openUrl: string; label: string }

/**
 * Safely parses only authorized Spotify and YouTube URLs into embeddable
 * HTTPS iframe URLs. Never trusts arbitrary iframe hosts or protocols.
 */
export function parseAuthorizedMusicLink(raw: string | undefined | null): ParsedMusicLink | null {
  if (!raw) return null
  const trimmed = raw.trim()
  if (!trimmed) return null

  let url: URL
  try {
    url = new URL(trimmed)
  } catch {
    return null
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
  const host = url.hostname.replace(/^www\./, '').toLowerCase()

  // Spotify: track, album, playlist, episode, show
  if (host === 'open.spotify.com') {
    const match = url.pathname.match(/^(?:\/intl-[a-z-]+)?\/(track|album|playlist|episode|show)\/([a-zA-Z0-9]+)$/)
    if (!match) return null
    const [, kind, id] = match
    return {
      provider: 'spotify',
      embedUrl: `https://open.spotify.com/embed/${kind}/${id}?utm_source=generator&theme=0`,
      openUrl: `https://open.spotify.com/${kind}/${id}`,
      label: 'Spotify',
    }
  }

  // YouTube: watch?v=, youtu.be/, embed/, shorts/
  let videoId: string | null = null
  if (host === 'youtu.be') {
    const seg = url.pathname.split('/').filter(Boolean)[0]
    if (seg && /^[a-zA-Z0-9_-]{11}$/.test(seg)) videoId = seg
  } else if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com') {
    if (url.pathname === '/watch') {
      const v = url.searchParams.get('v')
      if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) videoId = v
    } else {
      const m = url.pathname.match(/^\/(?:embed|shorts|live)\/([a-zA-Z0-9_-]{11})/)
      if (m) videoId = m[1]
    }
  }

  if (videoId) {
    return {
      provider: 'youtube',
      embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1`,
      openUrl: `https://www.youtube.com/watch?v=${videoId}`,
      label: 'YouTube',
    }
  }

  return null
}

export function isAuthorizedMusicUrl(raw: string | undefined | null): boolean {
  return parseAuthorizedMusicLink(raw) !== null
}
