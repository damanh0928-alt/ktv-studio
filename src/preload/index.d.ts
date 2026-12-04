export interface YouTubeSearchResult {
  videoId: string
  title: string
  channel: string
  duration: string
  thumbnail: string
}

export interface LocalSongPickResult {
  title: string
  audioPath: string
  mediaUrl: string
  lrcText: string
}

export interface LrcPickResult {
  filename: string
  lrcText: string
}

export interface RecordingItem {
  id: string
  filename: string
  title: string
  songTitle: string
  durationSec: number
  createdAt: number
  sizeBytes: number
  mediaUrl: string
}

export interface KtvApi {
  toggleFullscreen: () => Promise<boolean>
  getFullscreen: () => Promise<boolean>
  onFullscreenChanged: (cb: (isFullscreen: boolean) => void) => () => void
  searchYouTube: (query: string) => Promise<YouTubeSearchResult[]>
  pickLocalSong: () => Promise<LocalSongPickResult | null>
  pickLrcFile: () => Promise<LrcPickResult | null>
  listRecordings: () => Promise<RecordingItem[]>
  saveRecording: (payload: {
    songTitle: string
    durationSec: number
    buffer: Uint8Array
  }) => Promise<RecordingItem>
  deleteRecording: (id: string) => Promise<boolean>
  openRecordingsFolder: () => Promise<void>
}

declare global {
  interface Window {
    ktvApi: KtvApi
  }
}
