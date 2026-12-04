import { useEffect, useRef, useState } from 'react'
import {
  Microphone,
  MicrophoneSlash,
  Headphones,
  Record,
  StopCircle,
  SpeakerHigh,
  Waveform,
  SlidersHorizontal
} from '@phosphor-icons/react'
import { useKaraokeStore } from '../store/useKaraokeStore'
import { vocalEngine } from '../audio/vocalEngine'
import { formatTime } from '../utils/lrcParser'

export function VocalConsole() {
  const {
    currentSong,
    vocal,
    isRecording,
    recordingElapsedSec,
    updateVocal,
    setIsRecording,
    setRecordingElapsedSec,
    setRecordings,
    setActiveTab,
    showToast
  } = useKaraokeStore()

  const [mics, setMics] = useState<MediaDeviceInfo[]>([])
  const [showMicMenu, setShowMicMenu] = useState(false)
  const vuBarRef = useRef<HTMLDivElement | null>(null)
  const recIntervalRef = useRef<number | null>(null)

  useEffect(() => {
    void vocalEngine.listMicrophones().then(setMics)
  }, [vocal.micEnabled])

  // Smooth VU meter bar without React state re-renders
  useEffect(() => {
    let rafId = 0
    const tick = (): void => {
      if (vuBarRef.current) {
        const { micLevel } = vocalEngine.getLevels()
        const pct = Math.round(micLevel * 100)
        vuBarRef.current.style.width = `${pct}%`
        if (pct > 84) {
          vuBarRef.current.style.backgroundColor = '#EF4444'
        } else if (pct > 62) {
          vuBarRef.current.style.backgroundColor = '#F59E0B'
        } else {
          vuBarRef.current.style.backgroundColor = '#10B981'
        }
      }
      rafId = requestAnimationFrame(tick)
    }
    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [])

  const handleToggleMic = async (): Promise<void> => {
    if (vocal.micEnabled) {
      vocalEngine.disableMic()
      updateVocal({ micEnabled: false })
      showToast('Đã tắt Micro')
    } else {
      const ok = await vocalEngine.enableMic(vocal.selectedMicId || undefined)
      if (ok) {
        updateVocal({ micEnabled: true })
        showToast('Micro đã sẵn sàng — Chỉnh Echo/Reverb tùy ý nhé!')
      } else {
        showToast('Không thể mở Micro. Hãy kiểm tra quyền truy cập Micro trên máy.')
      }
    }
  }

  const handleSelectMic = async (deviceId: string): Promise<void> => {
    setShowMicMenu(false)
    updateVocal({ selectedMicId: deviceId })
    if (vocal.micEnabled) {
      await vocalEngine.enableMic(deviceId)
      showToast('Đã chuyển thiết bị Micro')
    }
  }

  const handleToggleMonitor = (): void => {
    const next = !vocal.monitorEnabled
    updateVocal({ monitorEnabled: next })
    showToast(
      next
        ? 'Đã bật nghe giọng trực tiếp (Nên đeo tai nghe để tránh hú loa)'
        : 'Đã tắt nghe giọng trực tiếp'
    )
  }

  const handleToggleRecord = async (): Promise<void> => {
    if (isRecording) {
      if (recIntervalRef.current) {
        window.clearInterval(recIntervalRef.current)
        recIntervalRef.current = null
      }
      setIsRecording(false)
      setRecordingElapsedSec(0)

      const result = await vocalEngine.stopRecording()
      if (result && result.buffer.byteLength > 0) {
        await window.ktvApi.saveRecording({
          songTitle: currentSong?.title || 'Bản thu Karaoke',
          durationSec: result.durationSec,
          buffer: result.buffer
        })
        const updated = await window.ktvApi.listRecordings()
        setRecordings(updated)
        setActiveTab('recordings')
        showToast('Đã lưu bản thu âm thành công!')
      }
      return
    }

    // Auto-enable mic if user clicks Record while mic is off
    if (!vocal.micEnabled) {
      const ok = await vocalEngine.enableMic(vocal.selectedMicId || undefined)
      if (ok) {
        updateVocal({ micEnabled: true })
      } else {
        showToast('Cần bật Micro để thu âm giọng hát')
        return
      }
    }

    const started = vocalEngine.startRecording()
    if (started) {
      setIsRecording(true)
      setRecordingElapsedSec(0)
      const startTs = Date.now()
      recIntervalRef.current = window.setInterval(() => {
        setRecordingElapsedSec(Math.floor((Date.now() - startTs) / 1000))
      }, 500)
      showToast('Đang thu âm giọng hát...')
    }
  }

  return (
    <footer className="relative flex flex-wrap items-center justify-between gap-4 rounded-[16px] border border-[#272734] bg-[#141419] px-4 py-3">
      {/* Left: Mic Toggle + VU Meter + Headphone Monitor */}
      <div className="flex items-center gap-3">
        <div className="relative flex items-center">
          <button
            type="button"
            onClick={handleToggleMic}
            className={`inline-flex h-10 items-center gap-2 rounded-l-[10px] px-3.5 text-sm font-bold transition-colors cursor-pointer ${
              vocal.micEnabled
                ? 'bg-[#F43F5E] text-white hover:bg-[#E11D48]'
                : 'bg-[#1C1C24] text-[#F4F4F7] border border-[#272734] hover:border-[#373748]'
            }`}
          >
            {vocal.micEnabled ? (
              <Microphone size={18} weight="fill" />
            ) : (
              <MicrophoneSlash size={18} weight="bold" />
            )}
            {vocal.micEnabled ? 'Mic Bật' : 'Bật Mic'}
          </button>

          <button
            type="button"
            onClick={() => setShowMicMenu((s) => !s)}
            title="Chọn thiết bị Micro"
            className={`flex h-10 w-8 items-center justify-center rounded-r-[10px] border-l border-black/20 transition-colors cursor-pointer ${
              vocal.micEnabled
                ? 'bg-[#E11D48] text-white hover:bg-[#BE123C]'
                : 'bg-[#1C1C24] text-[#A1A1B5] border border-l-0 border-[#272734] hover:text-white'
            }`}
          >
            <SlidersHorizontal size={15} weight="bold" />
          </button>

          {showMicMenu && (
            <div className="absolute bottom-12 left-0 z-40 w-64 rounded-[12px] border border-[#272734] bg-[#1C1C24] p-2 shadow-2xl">
              <p className="px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-[#6B6B80]">
                Chọn Micro đầu vào
              </p>
              {mics.length === 0 ? (
                <p className="px-2 py-2 text-xs text-[#A1A1B5]">
                  Bấm &ldquo;Bật Mic&rdquo; để nhận diện thiết bị
                </p>
              ) : (
                <div className="flex flex-col gap-1">
                  {mics.map((m, idx) => (
                    <button
                      key={m.deviceId || idx}
                      type="button"
                      onClick={() => handleSelectMic(m.deviceId)}
                      className={`w-full truncate rounded-[8px] px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer ${
                        vocal.selectedMicId === m.deviceId
                          ? 'bg-[#F43F5E]/20 text-[#F43F5E] font-semibold'
                          : 'text-[#F4F4F7] hover:bg-[#24242F]'
                      }`}
                    >
                      {m.label || `Microphone ${idx + 1}`}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Live VU Meter */}
        <div className="flex flex-col gap-1 w-24">
          <div className="flex items-center justify-between text-[11px] font-medium text-[#A1A1B5]">
            <span>Tín hiệu</span>
            <span className="font-mono text-[10px] text-[#6B6B80]">VU</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#0B0B0E] border border-[#272734]">
            <div
              ref={vuBarRef}
              className="h-full rounded-full transition-[width] duration-75"
              style={{ width: '0%', backgroundColor: '#10B981' }}
            />
          </div>
        </div>

        {/* Live Headphone Monitor Toggle */}
        <button
          type="button"
          onClick={handleToggleMonitor}
          title="Nghe trực tiếp giọng hát qua tai nghe (Monitor)"
          className={`inline-flex h-10 items-center gap-1.5 rounded-[10px] border px-3 text-xs font-semibold transition-colors cursor-pointer ${
            vocal.monitorEnabled
              ? 'border-[#F43F5E]/60 bg-[#4C1020]/60 text-white'
              : 'border-[#272734] bg-[#1C1C24] text-[#A1A1B5] hover:text-white'
          }`}
        >
          <Headphones size={16} weight={vocal.monitorEnabled ? 'fill' : 'bold'} />
          Nghe giọng
        </button>
      </div>

      {/* Center: Echo, Reverb, Mic Volume, Music Volume */}
      <div className="flex flex-1 flex-wrap items-center justify-center gap-5 px-2">
        {/* Echo */}
        <label className="flex flex-col gap-1 w-28">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1 font-medium text-[#A1A1B5]">
              <Waveform size={13} className="text-[#F43F5E]" /> Echo
            </span>
            <span className="font-mono text-[11px] text-[#F4F4F7]">
              {Math.round(vocal.echoAmount * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={vocal.echoAmount}
            onChange={(e) => updateVocal({ echoAmount: parseFloat(e.target.value) })}
            className="studio-slider w-full"
          />
        </label>

        {/* Reverb */}
        <label className="flex flex-col gap-1 w-28">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#A1A1B5]">Reverb</span>
            <span className="font-mono text-[11px] text-[#F4F4F7]">
              {Math.round(vocal.reverbAmount * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={vocal.reverbAmount}
            onChange={(e) => updateVocal({ reverbAmount: parseFloat(e.target.value) })}
            className="studio-slider w-full"
          />
        </label>

        {/* Mic Volume */}
        <label className="flex flex-col gap-1 w-28">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#A1A1B5]">Âm Mic</span>
            <span className="font-mono text-[11px] text-[#F4F4F7]">
              {Math.round(vocal.micVolume * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={1.5}
            step={0.05}
            value={vocal.micVolume}
            onChange={(e) => updateVocal({ micVolume: parseFloat(e.target.value) })}
            className="studio-slider w-full"
          />
        </label>

        {/* Music Volume */}
        <label className="flex flex-col gap-1 w-28">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1 font-medium text-[#A1A1B5]">
              <SpeakerHigh size={13} /> Nhạc
            </span>
            <span className="font-mono text-[11px] text-[#F4F4F7]">
              {Math.round(vocal.musicVolume * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={vocal.musicVolume}
            onChange={(e) => updateVocal({ musicVolume: parseFloat(e.target.value) })}
            className="studio-slider w-full"
          />
        </label>
      </div>

      {/* Right: Record Button */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={handleToggleRecord}
          className={`inline-flex h-10 items-center gap-2 rounded-[10px] px-4 text-sm font-bold transition-all active:scale-[0.98] cursor-pointer ${
            isRecording
              ? 'bg-[#EF4444] text-white shadow-[0_0_18px_rgba(239,68,68,0.4)]'
              : 'border border-[#F43F5E]/60 bg-[#4C1020]/50 text-[#F4F4F7] hover:bg-[#F43F5E] hover:text-white'
          }`}
        >
          {isRecording ? (
            <>
              <StopCircle size={18} weight="fill" className="animate-pulse" />
              <span className="font-mono">{formatTime(recordingElapsedSec)}</span>
              <span>Dừng thu</span>
            </>
          ) : (
            <>
              <Record size={18} weight="fill" className="text-[#F43F5E]" />
              <span>Thu âm</span>
            </>
          )}
        </button>
      </div>
    </footer>
  )
}
