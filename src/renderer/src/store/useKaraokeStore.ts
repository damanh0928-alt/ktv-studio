import { create } from 'zustand'
import { DockTab, KaraokeSong, StageTheme, VocalSettings } from '../types/karaoke'
import { DEMO_SONGS } from '../data/demoSongs'
import { vocalEngine } from '../audio/vocalEngine'

interface RecordingItem {
  id: string
  filename: string
  title: string
  songTitle: string
  durationSec: number
  createdAt: number
  sizeBytes: number
  mediaUrl: string
}

interface KaraokeStore {
  currentSong: KaraokeSong | null
  queue: KaraokeSong[]
  isPlaying: boolean
  stageTheme: StageTheme
  isFullscreen: boolean
  dockOpen: boolean
  activeTab: DockTab
  vocal: VocalSettings
  isRecording: boolean
  recordingElapsedSec: number
  recordings: RecordingItem[]
  toast: string | null

  // Actions
  playNow: (song: KaraokeSong) => void
  addToQueue: (song: KaraokeSong, prioritize?: boolean) => void
  prioritizeInQueue: (index: number) => void
  removeFromQueue: (index: number) => void
  moveQueueItem: (from: number, to: number) => void
  playNext: () => void
  clearQueue: () => void
  setIsPlaying: (playing: boolean) => void
  updateCurrentSongLrc: (lrcText: string) => void
  setStageTheme: (theme: StageTheme) => void
  setIsFullscreen: (fs: boolean) => void
  setDockOpen: (open: boolean) => void
  setActiveTab: (tab: DockTab) => void
  updateVocal: (patch: Partial<VocalSettings>) => void
  setIsRecording: (rec: boolean) => void
  setRecordingElapsedSec: (sec: number) => void
  setRecordings: (items: RecordingItem[]) => void
  showToast: (msg: string) => void
}

let toastTimeout: number | null = null

export const useKaraokeStore = create<KaraokeStore>((set, get) => ({
  currentSong: DEMO_SONGS[0],
  queue: [DEMO_SONGS[1]],
  isPlaying: false,
  stageTheme: 'midnight-gold',
  isFullscreen: false,
  dockOpen: true,
  activeTab: 'queue',
  vocal: {
    micEnabled: false,
    monitorEnabled: false,
    selectedMicId: '',
    micVolume: 1.0,
    musicVolume: 0.8,
    echoAmount: 0.35,
    echoDelayMs: 240,
    reverbAmount: 0.3
  },
  isRecording: false,
  recordingElapsedSec: 0,
  recordings: [],
  toast: null,

  playNow: (song) => {
    set({ currentSong: { ...song, id: `${song.id}_${Date.now()}` }, isPlaying: true })
  },

  addToQueue: (song, prioritize = false) => {
    const entry: KaraokeSong = { ...song, id: `${song.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}` }
    const { currentSong, queue } = get()
    if (!currentSong) {
      set({ currentSong: entry, isPlaying: true })
      get().showToast(`Đang phát: ${song.title}`)
      return
    }
    const nextQueue = prioritize ? [entry, ...queue] : [...queue, entry]
    set({ queue: nextQueue })
    get().showToast(prioritize ? `Đã ưu tiên hát tiếp: ${song.title}` : `Đã thêm vào hàng chờ: ${song.title}`)
  },

  prioritizeInQueue: (index) => {
    const { queue } = get()
    if (index <= 0 || index >= queue.length) return
    const item = queue[index]
    const nextQueue = [item, ...queue.slice(0, index), ...queue.slice(index + 1)]
    set({ queue: nextQueue })
    get().showToast(`Đã đưa lên đầu hàng chờ: ${item.title}`)
  },

  removeFromQueue: (index) => {
    const { queue } = get()
    set({ queue: queue.filter((_, i) => i !== index) })
  },

  moveQueueItem: (from, to) => {
    const { queue } = get()
    if (to < 0 || to >= queue.length || from === to) return
    const next = [...queue]
    const [moved] = next.splice(from, 1)
    next.splice(to, 0, moved)
    set({ queue: next })
  },

  playNext: () => {
    const { queue } = get()
    if (queue.length === 0) {
      set({ isPlaying: false })
      get().showToast('Hàng chờ đã hết bài — Hãy chọn thêm bài hát nhé!')
      return
    }
    const [nextSong, ...rest] = queue
    set({ currentSong: nextSong, queue: rest, isPlaying: true })
  },

  clearQueue: () => {
    set({ queue: [] })
    get().showToast('Đã xóa toàn bộ hàng chờ')
  },

  setIsPlaying: (playing) => set({ isPlaying: playing }),

  updateCurrentSongLrc: (lrcText) => {
    const { currentSong } = get()
    if (!currentSong) return
    set({ currentSong: { ...currentSong, lrcText } })
    get().showToast('Đã nạp lời bài hát (.lrc) thành công')
  },

  setStageTheme: (stageTheme) => set({ stageTheme }),
  setIsFullscreen: (isFullscreen) => set({ isFullscreen }),
  setDockOpen: (dockOpen) => set({ dockOpen }),
  setActiveTab: (activeTab) => set({ activeTab, dockOpen: true }),

  updateVocal: (patch) => {
    const next = { ...get().vocal, ...patch }
    set({ vocal: next })
    vocalEngine.applySettings(next)
  },

  setIsRecording: (isRecording) => set({ isRecording }),
  setRecordingElapsedSec: (recordingElapsedSec) => set({ recordingElapsedSec }),
  setRecordings: (recordings) => set({ recordings }),

  showToast: (msg) => {
    if (toastTimeout) window.clearTimeout(toastTimeout)
    set({ toast: msg })
    toastTimeout = window.setTimeout(() => {
      set({ toast: null })
    }, 2800)
  }
}))
