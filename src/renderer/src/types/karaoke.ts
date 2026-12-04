export type SongSourceType = 'youtube' | 'lrc-local' | 'lrc-demo'

export interface LrcLine {
  time: number // seconds
  text: string
}

export interface KaraokeSong {
  id: string
  title: string
  artist: string
  sourceType: SongSourceType
  durationText?: string
  thumbnail?: string
  // For YouTube songs
  youtubeId?: string
  // For Local LRC songs
  mediaUrl?: string
  lrcText?: string
  // For built-in demo synth songs
  demoTempoBpm?: number
  demoDurationSec?: number
}

export type StageTheme = 'midnight-gold' | 'crimson-club' | 'acoustic-vinyl'

export interface VocalSettings {
  micEnabled: boolean
  monitorEnabled: boolean
  selectedMicId: string
  micVolume: number // 0..1.5
  musicVolume: number // 0..1
  echoAmount: number // 0..1
  echoDelayMs: number // 120..450
  reverbAmount: number // 0..1
}

export type DockTab = 'queue' | 'catalog' | 'recordings'
