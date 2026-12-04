import { LrcLine } from '../types/karaoke'

const TIMESTAMP_REGEX = /\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g

export function parseLrc(rawText: string): LrcLine[] {
  if (!rawText.trim()) return []
  const lines: LrcLine[] = []

  for (const rawLine of rawText.split(/\r?\n/)) {
    const matches = [...rawLine.matchAll(TIMESTAMP_REGEX)]
    if (matches.length === 0) continue

    const lyricText = rawLine.replace(TIMESTAMP_REGEX, '').trim()
    if (!lyricText) continue

    for (const match of matches) {
      const minutes = parseInt(match[1], 10)
      const seconds = parseInt(match[2], 10)
      const fracStr = match[3] ?? '0'
      const frac =
        fracStr.length === 3
          ? parseInt(fracStr, 10) / 1000
          : fracStr.length === 2
            ? parseInt(fracStr, 10) / 100
            : parseInt(fracStr, 10) / 10

      lines.push({
        time: minutes * 60 + seconds + frac,
        text: lyricText
      })
    }
  }

  return lines.sort((a, b) => a.time - b.time)
}

export function getActiveLyricState(
  lines: LrcLine[],
  currentTime: number
): { activeIndex: number; lineProgress: number } {
  if (lines.length === 0) return { activeIndex: -1, lineProgress: 0 }

  let activeIndex = -1
  for (let i = 0; i < lines.length; i++) {
    if (currentTime >= lines[i].time) {
      activeIndex = i
    } else {
      break
    }
  }

  if (activeIndex === -1) return { activeIndex: -1, lineProgress: 0 }

  const startTime = lines[activeIndex].time
  const endTime =
    activeIndex + 1 < lines.length ? lines[activeIndex + 1].time : startTime + 4.5
  const duration = Math.max(0.4, endTime - startTime)
  const lineProgress = Math.min(1, Math.max(0, (currentTime - startTime) / duration))

  return { activeIndex, lineProgress }
}

export function extractYouTubeId(input: string): string | null {
  const trimmed = input.trim()
  if (!trimmed) return null

  // Raw 11-char video ID
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed
  }

  try {
    const url = new URL(trimmed)
    if (url.hostname.includes('youtu.be')) {
      const id = url.pathname.replace('/', '').slice(0, 11)
      return id.length === 11 ? id : null
    }
    if (url.hostname.includes('youtube.com')) {
      const v = url.searchParams.get('v')
      if (v && v.length === 11) return v
      const parts = url.pathname.split('/').filter(Boolean)
      const embedIdx = parts.findIndex((p) => p === 'embed' || p === 'shorts' || p === 'live')
      if (embedIdx !== -1 && parts[embedIdx + 1]?.length === 11) {
        return parts[embedIdx + 1]
      }
    }
  } catch {
    return null
  }

  return null
}

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00'
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}
