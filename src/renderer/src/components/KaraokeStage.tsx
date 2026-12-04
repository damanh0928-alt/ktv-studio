import { useEffect, useState } from 'react'
import {
  SkipForward,
  CornersOut,
  CornersIn,
  Sparkle,
  MicrophoneStage
} from '@phosphor-icons/react'
import { useKaraokeStore } from '../store/useKaraokeStore'
import { StageBackdrop } from './StageBackdrop'
import { YouTubeStage } from './YouTubeStage'
import { LrcStage } from './LrcStage'
import { StageTheme } from '../types/karaoke'

const THEME_LABELS: Record<StageTheme, string> = {
  'midnight-gold': 'Sân khấu Vàng Đêm',
  'crimson-club': 'Ánh đèn Đỏ Club',
  'acoustic-vinyl': 'Phòng Acoustic'
}

export function KaraokeStage() {
  const {
    currentSong,
    queue,
    isPlaying,
    stageTheme,
    isFullscreen,
    vocal,
    setIsPlaying,
    playNext,
    updateCurrentSongLrc,
    setStageTheme
  } = useKaraokeStore()

  const [hudVisible, setHudVisible] = useState(true)

  // Auto-hide stage HUD in Fullscreen / TV Mode when mouse is idle
  useEffect(() => {
    if (!isFullscreen) {
      setHudVisible(true)
      return
    }
    let timer: number | null = null
    const reveal = (): void => {
      setHudVisible(true)
      if (timer) window.clearTimeout(timer)
      timer = window.setTimeout(() => setHudVisible(false), 3000)
    }
    reveal()
    window.addEventListener('mousemove', reveal)
    return () => {
      if (timer) window.clearTimeout(timer)
      window.removeEventListener('mousemove', reveal)
    }
  }, [isFullscreen])

  const handleToggleFullscreen = async (): Promise<void> => {
    await window.ktvApi.toggleFullscreen()
  }

  const cycleTheme = (): void => {
    const order: StageTheme[] = ['midnight-gold', 'crimson-club', 'acoustic-vinyl']
    const next = order[(order.indexOf(stageTheme) + 1) % order.length]
    setStageTheme(next)
  }

  const nextSong = queue[0]

  return (
    <div className="relative flex flex-1 flex-col overflow-hidden rounded-[16px] border border-[#272734] bg-[#0B0B0E]">
      {/* Animated Audio-Reactive Stage Backdrop */}
      <StageBackdrop theme={stageTheme} active={isPlaying || vocal.micEnabled} />

      {/* Main Stage Content */}
      {!currentSong ? (
        <div className="relative z-10 flex h-full w-full flex-col items-center justify-center gap-3 text-center px-6">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#1C1C24] border border-[#272734] text-[#F43F5E]">
            <MicrophoneStage size={32} weight="fill" />
          </div>
          <h2 className="text-xl font-bold text-[#F4F4F7]">Sân khấu đang sẵn sàng</h2>
          <p className="max-w-md text-sm text-[#A1A1B5]">
            Tìm bài Karaoke YouTube trên thanh tìm kiếm, dán link YouTube, hoặc chọn bài Demo LRC ở
            bảng bên phải để bắt đầu hát!
          </p>
        </div>
      ) : currentSong.sourceType === 'youtube' && currentSong.youtubeId ? (
        <YouTubeStage
          videoId={currentSong.youtubeId}
          musicVolume={vocal.musicVolume}
          isPlaying={isPlaying}
          onEnded={playNext}
          onPlayStateChange={setIsPlaying}
        />
      ) : (
        <LrcStage
          song={currentSong}
          isPlaying={isPlaying}
          isFullscreen={isFullscreen}
          onPlayStateChange={setIsPlaying}
          onEnded={playNext}
          onAttachLrc={updateCurrentSongLrc}
        />
      )}

      {/* Floating TV / Stage Overlay Bar */}
      <div
        className={`pointer-events-none absolute top-3 right-3 left-3 z-20 flex items-center justify-between gap-2 transition-opacity duration-300 ${
          hudVisible ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {/* Next Up Ticker */}
        <div className="pointer-events-auto flex items-center gap-2">
          {nextSong && (
            <div className="flex items-center gap-2 rounded-full border border-[#272734] bg-[#0B0B0E]/85 px-3.5 py-1.5 text-xs backdrop-blur-md">
              <span className="font-bold uppercase tracking-wider text-[#F43F5E]">Tiếp theo</span>
              <span className="max-w-[220px] truncate font-medium text-[#F4F4F7]">
                {nextSong.title}
              </span>
            </div>
          )}
        </div>

        {/* Stage Quick Actions */}
        <div className="pointer-events-auto flex items-center gap-2">
          {currentSong?.sourceType !== 'youtube' && (
            <button
              type="button"
              onClick={cycleTheme}
              title="Đổi hiệu ứng ánh sáng sân khấu"
              className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#272734] bg-[#0B0B0E]/85 px-3 py-1.5 text-xs font-semibold text-[#F4F4F7] backdrop-blur-md hover:border-[#F43F5E]/60 transition-colors cursor-pointer"
            >
              <Sparkle size={14} weight="fill" className="text-[#F43F5E]" />
              {THEME_LABELS[stageTheme]}
            </button>
          )}

          <button
            type="button"
            onClick={playNext}
            title="Qua bài tiếp theo"
            className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#272734] bg-[#0B0B0E]/85 px-3 py-1.5 text-xs font-semibold text-[#F4F4F7] backdrop-blur-md hover:border-[#F43F5E]/60 transition-colors cursor-pointer"
          >
            <SkipForward size={14} weight="fill" />
            Qua bài
          </button>

          <button
            type="button"
            onClick={handleToggleFullscreen}
            title={isFullscreen ? 'Thoát toàn màn hình (F11)' : 'Chế độ TV Toàn màn hình (F11)'}
            className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#272734] bg-[#0B0B0E]/85 px-3 py-1.5 text-xs font-semibold text-[#F4F4F7] backdrop-blur-md hover:border-[#F43F5E]/60 transition-colors cursor-pointer"
          >
            {isFullscreen ? <CornersIn size={15} weight="bold" /> : <CornersOut size={15} weight="bold" />}
            {isFullscreen ? 'Thu nhỏ' : 'TV Mode'}
          </button>
        </div>
      </div>
    </div>
  )
}
