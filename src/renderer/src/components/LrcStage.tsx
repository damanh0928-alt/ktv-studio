import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Play,
  Pause,
  ArrowCounterClockwise,
  FileText,
  MusicNotes
} from '@phosphor-icons/react'
import { KaraokeSong } from '../types/karaoke'
import { formatTime, getActiveLyricState, parseLrc } from '../utils/lrcParser'
import { vocalEngine } from '../audio/vocalEngine'

interface LrcStageProps {
  song: KaraokeSong
  isPlaying: boolean
  isFullscreen: boolean
  onPlayStateChange: (playing: boolean) => void
  onEnded: () => void
  onAttachLrc: (lrcText: string) => void
}

export function LrcStage({
  song,
  isPlaying,
  isFullscreen,
  onPlayStateChange,
  onEnded,
  onAttachLrc
}: LrcStageProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(song.demoDurationSec ?? 0)
  const demoRafRef = useRef<number>(0)
  const demoLastTickRef = useRef<number>(0)

  const lines = useMemo(() => parseLrc(song.lrcText ?? ''), [song.lrcText])
  const { activeIndex, lineProgress } = useMemo(
    () => getActiveLyricState(lines, currentTime),
    [lines, currentTime]
  )

  const isDemo = song.sourceType === 'lrc-demo'

  // Reset when song changes
  useEffect(() => {
    setCurrentTime(0)
    setDuration(song.demoDurationSec ?? 0)
    vocalEngine.stopDemoBacking()

    if (!isDemo && audioRef.current && song.mediaUrl) {
      audioRef.current.currentTime = 0
      vocalEngine.connectAudioElement(audioRef.current)
      if (isPlaying) {
        void audioRef.current.play().catch(() => onPlayStateChange(false))
      }
    }
  }, [song.id])

  // Demo Synth Clock & Playback
  useEffect(() => {
    if (!isDemo) return

    if (isPlaying) {
      vocalEngine.startDemoBacking(song.demoTempoBpm ?? 84)
      demoLastTickRef.current = performance.now()

      const tick = (now: number): void => {
        const dt = (now - demoLastTickRef.current) / 1000
        demoLastTickRef.current = now
        setCurrentTime((prev) => {
          const next = prev + dt
          const total = song.demoDurationSec ?? 50
          if (next >= total) {
            vocalEngine.stopDemoBacking()
            onEnded()
            return total
          }
          return next
        })
        demoRafRef.current = requestAnimationFrame(tick)
      }
      demoRafRef.current = requestAnimationFrame(tick)
    } else {
      vocalEngine.stopDemoBacking()
    }

    return () => {
      cancelAnimationFrame(demoRafRef.current)
      vocalEngine.stopDemoBacking()
    }
  }, [isDemo, isPlaying, song.id])

  // Local Audio Playback Sync
  useEffect(() => {
    if (isDemo || !audioRef.current) return
    if (isPlaying) {
      vocalEngine.connectAudioElement(audioRef.current)
      void audioRef.current.play().catch(() => onPlayStateChange(false))
    } else {
      audioRef.current.pause()
    }
  }, [isDemo, isPlaying])

  const handleSeek = (val: number): void => {
    setCurrentTime(val)
    if (!isDemo && audioRef.current) {
      audioRef.current.currentTime = val
    }
  }

  const handleRestart = (): void => {
    handleSeek(0)
    onPlayStateChange(true)
  }

  const handlePickLrc = async (): Promise<void> => {
    const res = await window.ktvApi.pickLrcFile()
    if (res?.lrcText) {
      onAttachLrc(res.lrcText)
    }
  }

  const prevLine = activeIndex > 0 ? lines[activeIndex - 1] : null
  const activeLine = activeIndex >= 0 ? lines[activeIndex] : null
  const nextLine = activeIndex + 1 < lines.length ? lines[activeIndex + 1] : null
  const nextLine2 = activeIndex + 2 < lines.length ? lines[activeIndex + 2] : null

  return (
    <div className="relative z-10 flex h-full w-full flex-col justify-between px-8 py-7 select-none">
      {!isDemo && song.mediaUrl && (
        <audio
          ref={audioRef}
          src={song.mediaUrl}
          crossOrigin="anonymous"
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onEnded={onEnded}
        />
      )}

      {/* Top Song Info */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#F43F5E]/15 border border-[#F43F5E]/30 text-[#F43F5E]">
            <MusicNotes size={20} weight="fill" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#F4F4F7] leading-tight">{song.title}</h2>
            <p className="text-xs text-[#A1A1B5]">{song.artist}</p>
          </div>
        </div>

        {!isDemo && (
          <button
            type="button"
            onClick={handlePickLrc}
            className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#272734] bg-[#141419]/85 px-3 py-1.5 text-xs font-semibold text-[#F4F4F7] hover:border-[#F43F5E]/60 hover:bg-[#1C1C24] transition-colors cursor-pointer"
          >
            <FileText size={15} weight="bold" />
            {lines.length > 0 ? 'Đổi file .lrc' : 'Nạp lời .lrc'}
          </button>
        )}
      </div>

      {/* Center Karaoke Lyrics Stage */}
      <div className="my-auto flex flex-col items-center justify-center gap-4 text-center px-4">
        {lines.length === 0 ? (
          <div className="flex flex-col items-center gap-3">
            <p className="text-2xl font-bold text-[#F4F4F7]">Chưa có lời chạy chữ (.lrc)</p>
            <p className="max-w-md text-sm text-[#A1A1B5]">
              Nhạc beat vẫn đang phát bình thường. Bạn có thể bấm nút &ldquo;Nạp lời .lrc&rdquo; ở
              góc trên để hiển thị chữ chạy karaoke theo nhịp!
            </p>
          </div>
        ) : (
          <>
            {/* Previous Line */}
            <p
              className={`min-h-[28px] font-medium text-[#6B6B80] transition-all duration-300 ${
                isFullscreen ? 'text-2xl' : 'text-lg'
              }`}
            >
              {prevLine?.text ?? ''}
            </p>

            {/* Active Karaoke Highlight Line */}
            <div className="min-h-[64px] flex items-center justify-center px-2">
              {activeLine ? (
                <p
                  className={`font-bold tracking-tight leading-snug transition-all duration-200 ${
                    isFullscreen ? 'text-5xl' : 'text-3xl md:text-4xl'
                  }`}
                  style={{
                    backgroundImage: `linear-gradient(90deg, #F43F5E ${Math.round(
                      lineProgress * 100
                    )}%, #F4F4F7 ${Math.round(lineProgress * 100)}%)`,
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    filter: 'drop-shadow(0 2px 14px rgba(244, 63, 94, 0.28))'
                  }}
                >
                  {activeLine.text}
                </p>
              ) : (
                <p
                  className={`font-semibold text-[#A1A1B5] ${
                    isFullscreen ? 'text-3xl' : 'text-2xl'
                  }`}
                >
                  {isPlaying ? 'Chuẩn bị vào nhạc...' : 'Bấm Phát để bắt đầu hát'}
                </p>
              )}
            </div>

            {/* Upcoming Lines */}
            <p
              className={`min-h-[36px] font-semibold text-[#A1A1B5] transition-all duration-300 ${
                isFullscreen ? 'text-3xl' : 'text-xl'
              }`}
            >
              {nextLine?.text ?? ''}
            </p>
            <p
              className={`min-h-[26px] font-medium text-[#6B6B80]/80 transition-all duration-300 ${
                isFullscreen ? 'text-xl' : 'text-base'
              }`}
            >
              {nextLine2?.text ?? ''}
            </p>
          </>
        )}
      </div>

      {/* Bottom Transport Controls */}
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-2.5 rounded-[14px] border border-[#272734]/90 bg-[#141419]/80 px-4 py-3 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <span className="w-11 text-right font-mono text-xs text-[#A1A1B5]">
            {formatTime(currentTime)}
          </span>
          <input
            type="range"
            min={0}
            max={Math.max(1, duration)}
            step={0.1}
            value={Math.min(currentTime, Math.max(1, duration))}
            onChange={(e) => handleSeek(parseFloat(e.target.value))}
            className="studio-slider flex-1"
            aria-label="Tua thời gian bài hát"
          />
          <span className="w-11 font-mono text-xs text-[#A1A1B5]">{formatTime(duration)}</span>
        </div>

        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={handleRestart}
            title="Hát lại từ đầu"
            className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-[#272734] bg-[#1C1C24] text-[#A1A1B5] hover:text-white hover:border-[#373748] transition-colors cursor-pointer"
          >
            <ArrowCounterClockwise size={17} weight="bold" />
          </button>

          <button
            type="button"
            onClick={() => onPlayStateChange(!isPlaying)}
            className="flex h-10 items-center gap-2 rounded-[10px] bg-[#F43F5E] px-5 text-sm font-bold text-white hover:bg-[#E11D48] active:scale-[0.98] transition-all cursor-pointer"
          >
            {isPlaying ? <Pause size={18} weight="fill" /> : <Play size={18} weight="fill" />}
            {isPlaying ? 'Tạm dừng' : 'Bắt đầu hát'}
          </button>
        </div>
      </div>
    </div>
  )
}
