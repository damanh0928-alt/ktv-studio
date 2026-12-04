import { useEffect, useState } from 'react'
import {
  Queue,
  MusicNotesPlus,
  CassetteTape,
  Play,
  Plus,
  ArrowUp,
  Trash,
  FolderOpen,
  MagnifyingGlass,
  YoutubeLogo,
  UploadSimple,
  CaretUp,
  CaretDown
} from '@phosphor-icons/react'
import { useKaraokeStore } from '../store/useKaraokeStore'
import { DEMO_SONGS } from '../data/demoSongs'
import { KaraokeSong } from '../types/karaoke'
import { extractYouTubeId, formatTime } from '../utils/lrcParser'

interface StudioDockProps {
  externalSearchQuery: string
  onSearchConsumed: () => void
}

export function StudioDock({ externalSearchQuery, onSearchConsumed }: StudioDockProps) {
  const {
    currentSong,
    queue,
    activeTab,
    recordings,
    setActiveTab,
    playNow,
    addToQueue,
    prioritizeInQueue,
    removeFromQueue,
    moveQueueItem,
    clearQueue,
    setRecordings,
    showToast
  } = useKaraokeStore()

  const [query, setQuery] = useState('')
  const [searching, setSearching] = useState(false)
  const [ytResults, setYtResults] = useState<KaraokeSong[]>([])
  const [searchError, setSearchError] = useState<string | null>(null)

  const runSearch = async (rawInput: string): Promise<void> => {
    const trimmed = rawInput.trim()
    if (!trimmed) return
    setSearchError(null)

    // Check if user pasted a YouTube URL or Video ID directly
    const ytId = extractYouTubeId(trimmed)
    if (ytId) {
      const directSong: KaraokeSong = {
        id: `yt_${ytId}`,
        title: `YouTube Karaoke (${ytId})`,
        artist: 'Link YouTube trực tiếp',
        sourceType: 'youtube',
        youtubeId: ytId,
        thumbnail: `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`
      }
      addToQueue(directSong, true)
      setQuery('')
      return
    }

    setSearching(true)
    try {
      const searchStr = trimmed.toLowerCase().includes('karaoke') ? trimmed : `${trimmed} karaoke`
      const items = await window.ktvApi.searchYouTube(searchStr)
      if (items.length === 0) {
        setSearchError('Không tìm thấy kết quả YouTube. Thử từ khóa khác hoặc dán link YouTube trực tiếp.')
      }
      setYtResults(
        items.map((item) => ({
          id: `yt_${item.videoId}`,
          title: item.title,
          artist: item.channel,
          sourceType: 'youtube',
          youtubeId: item.videoId,
          durationText: item.duration,
          thumbnail: item.thumbnail
        }))
      )
    } catch {
      setSearchError('Lỗi tìm kiếm YouTube. Kiểm tra kết nối mạng nhé.')
    } finally {
      setSearching(false)
    }
  }

  // Handle search triggered from TopBar
  useEffect(() => {
    if (!externalSearchQuery) return
    const q = externalSearchQuery
    onSearchConsumed()
    setQuery(q)
    void runSearch(q)
  }, [externalSearchQuery])

  const handlePickLocalSong = async (): Promise<void> => {
    const picked = await window.ktvApi.pickLocalSong()
    if (!picked) return
    const localSong: KaraokeSong = {
      id: `local_${Date.now()}`,
      title: picked.title,
      artist: picked.lrcText ? 'Nhạc máy + Lời .lrc' : 'Nhạc beat từ máy',
      sourceType: 'lrc-local',
      mediaUrl: picked.mediaUrl,
      lrcText: picked.lrcText
    }
    playNow(localSong)
    showToast(`Đã mở file nhạc: ${picked.title}`)
  }

  const handleDeleteRecording = async (id: string): Promise<void> => {
    await window.ktvApi.deleteRecording(id)
    const updated = await window.ktvApi.listRecordings()
    setRecordings(updated)
    showToast('Đã xóa bản thu âm')
  }

  const formatBytes = (bytes: number): string => {
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  return (
    <aside className="flex w-[360px] shrink-0 flex-col overflow-hidden rounded-[16px] border border-[#272734] bg-[#141419]">
      {/* Tab Bar */}
      <div className="grid grid-cols-3 border-b border-[#272734] p-1.5 gap-1">
        <button
          type="button"
          onClick={() => setActiveTab('queue')}
          className={`flex items-center justify-center gap-1.5 rounded-[10px] py-2 text-xs font-bold transition-colors cursor-pointer ${
            activeTab === 'queue'
              ? 'bg-[#1C1C24] text-white border border-[#373748]'
              : 'text-[#A1A1B5] hover:text-white'
          }`}
        >
          <Queue size={15} weight="bold" />
          Hàng chờ
          {queue.length > 0 && (
            <span className="rounded-full bg-[#F43F5E] px-1.5 py-0.5 font-mono text-[10px] text-white leading-none">
              {queue.length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('catalog')}
          className={`flex items-center justify-center gap-1.5 rounded-[10px] py-2 text-xs font-bold transition-colors cursor-pointer ${
            activeTab === 'catalog'
              ? 'bg-[#1C1C24] text-white border border-[#373748]'
              : 'text-[#A1A1B5] hover:text-white'
          }`}
        >
          <MusicNotesPlus size={15} weight="bold" />
          Kho nhạc
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('recordings')}
          className={`flex items-center justify-center gap-1.5 rounded-[10px] py-2 text-xs font-bold transition-colors cursor-pointer ${
            activeTab === 'recordings'
              ? 'bg-[#1C1C24] text-white border border-[#373748]'
              : 'text-[#A1A1B5] hover:text-white'
          }`}
        >
          <CassetteTape size={15} weight="bold" />
          Thu âm
          {recordings.length > 0 && (
            <span className="rounded-full bg-[#272734] px-1.5 py-0.5 font-mono text-[10px] text-[#F4F4F7] leading-none">
              {recordings.length}
            </span>
          )}
        </button>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto p-3">
        {/* QUEUE TAB */}
        {activeTab === 'queue' && (
          <div className="flex flex-col gap-3">
            {currentSong && (
              <div className="rounded-[12px] border border-[#F43F5E]/40 bg-[#4C1020]/30 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#F43F5E]">
                  Đang phát trên sân khấu
                </p>
                <p className="mt-1 truncate text-sm font-bold text-white">{currentSong.title}</p>
                <p className="truncate text-xs text-[#A1A1B5]">{currentSong.artist}</p>
              </div>
            )}

            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#6B6B80]">
                Danh sách chờ ({queue.length})
              </h3>
              {queue.length > 0 && (
                <button
                  type="button"
                  onClick={clearQueue}
                  className="text-xs font-medium text-[#A1A1B5] hover:text-[#F43F5E] transition-colors cursor-pointer"
                >
                  Xóa hết
                </button>
              )}
            </div>

            {queue.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-[12px] border border-dashed border-[#272734] py-10 px-4 text-center">
                <p className="text-sm font-semibold text-[#F4F4F7]">Hàng chờ đang trống</p>
                <p className="mt-1 text-xs text-[#A1A1B5]">
                  Mở tab Kho nhạc để tìm bài Karaoke YouTube hoặc tải beat MP3 + lời LRC.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('catalog')}
                  className="mt-3 rounded-[10px] bg-[#F43F5E] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#E11D48] transition-colors cursor-pointer"
                >
                  Chọn bài hát ngay
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {queue.map((song, idx) => (
                  <div
                    key={song.id}
                    className="group flex items-center gap-2.5 rounded-[12px] border border-[#272734] bg-[#1C1C24] p-2.5 hover:border-[#373748] transition-colors"
                  >
                    <span className="w-5 text-center font-mono text-xs font-bold text-[#6B6B80]">
                      {idx + 1}
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-[#F4F4F7]">{song.title}</p>
                      <p className="truncate text-[11px] text-[#A1A1B5]">{song.artist}</p>
                    </div>

                    <div className="flex items-center gap-1">
                      {idx > 0 && (
                        <button
                          type="button"
                          onClick={() => prioritizeInQueue(idx)}
                          title="Ưu tiên hát tiếp"
                          className="flex h-7 w-7 items-center justify-center rounded-[8px] text-[#A1A1B5] hover:bg-[#F43F5E]/20 hover:text-[#F43F5E] transition-colors cursor-pointer"
                        >
                          <ArrowUp size={14} weight="bold" />
                        </button>
                      )}
                      <div className="flex flex-col">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveQueueItem(idx, idx - 1)}
                          className="text-[#6B6B80] hover:text-white disabled:opacity-30 cursor-pointer"
                          title="Lên"
                        >
                          <CaretUp size={12} weight="bold" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === queue.length - 1}
                          onClick={() => moveQueueItem(idx, idx + 1)}
                          className="text-[#6B6B80] hover:text-white disabled:opacity-30 cursor-pointer"
                          title="Xuống"
                        >
                          <CaretDown size={12} weight="bold" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          removeFromQueue(idx)
                          playNow(song)
                        }}
                        title="Hát ngay"
                        className="flex h-7 w-7 items-center justify-center rounded-[8px] bg-[#24242F] text-white hover:bg-[#F43F5E] transition-colors cursor-pointer"
                      >
                        <Play size={13} weight="fill" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFromQueue(idx)}
                        title="Xóa khỏi hàng chờ"
                        className="flex h-7 w-7 items-center justify-center rounded-[8px] text-[#6B6B80] hover:bg-[#EF4444]/15 hover:text-[#EF4444] transition-colors cursor-pointer"
                      >
                        <Trash size={14} weight="bold" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* CATALOG TAB */}
        {activeTab === 'catalog' && (
          <div className="flex flex-col gap-3">
            {/* Local MP3 + LRC Upload */}
            <button
              type="button"
              onClick={handlePickLocalSong}
              className="flex items-center justify-center gap-2 rounded-[12px] border border-dashed border-[#373748] bg-[#1C1C24] px-3 py-3 text-xs font-bold text-[#F4F4F7] hover:border-[#F43F5E] hover:bg-[#24242F] transition-colors cursor-pointer"
            >
              <UploadSimple size={16} weight="bold" className="text-[#F43F5E]" />
              Mở file nhạc MP3/WAV + tự nhận lời (.lrc)
            </button>

            {/* YouTube Search / Paste Link */}
            <form
              onSubmit={(e) => {
                e.preventDefault()
                void runSearch(query)
              }}
              className="flex gap-1.5"
            >
              <div className="relative flex-1">
                <MagnifyingGlass
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#6B6B80]"
                />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Tìm bài YouTube hoặc dán link..."
                  className="h-9 w-full rounded-[10px] border border-[#272734] bg-[#0B0B0E] pl-8 pr-3 text-xs text-[#F4F4F7] placeholder:text-[#6B6B80] focus:border-[#F43F5E] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={searching}
                className="h-9 rounded-[10px] bg-[#F43F5E] px-3 text-xs font-bold text-white hover:bg-[#E11D48] disabled:opacity-50 transition-colors cursor-pointer"
              >
                {searching ? 'Đang tìm...' : 'Tìm'}
              </button>
            </form>

            {searchError && (
              <p className="rounded-[10px] border border-[#EF4444]/30 bg-[#EF4444]/10 p-2.5 text-xs text-[#FCA5A5]">
                {searchError}
              </p>
            )}

            {/* Search Results */}
            {ytResults.length > 0 && (
              <div className="flex flex-col gap-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#F43F5E]">
                  Kết quả YouTube Karaoke
                </p>
                {ytResults.map((song) => (
                  <SongCard
                    key={song.id}
                    song={song}
                    onPlay={() => playNow(song)}
                    onQueue={() => addToQueue(song)}
                  />
                ))}
              </div>
            )}

            {/* Starter Demo & Quick Picks */}
            <div className="flex flex-col gap-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B6B80]">
                Bài hát Demo LRC & Gợi ý nhanh
              </p>
              {DEMO_SONGS.map((song) => (
                <SongCard
                  key={song.id}
                  song={song}
                  onPlay={() => playNow(song)}
                  onQueue={() => addToQueue(song)}
                />
              ))}
            </div>
          </div>
        )}

        {/* RECORDINGS TAB */}
        {activeTab === 'recordings' && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#6B6B80]">
                Bản thu đã lưu ({recordings.length})
              </h3>
              <button
                type="button"
                onClick={() => void window.ktvApi.openRecordingsFolder()}
                className="inline-flex items-center gap-1 rounded-[8px] border border-[#272734] bg-[#1C1C24] px-2.5 py-1 text-[11px] font-semibold text-[#F4F4F7] hover:border-[#F43F5E]/60 transition-colors cursor-pointer"
              >
                <FolderOpen size={13} weight="bold" />
                Mở thư mục
              </button>
            </div>

            {recordings.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-[12px] border border-dashed border-[#272734] py-10 px-4 text-center">
                <p className="text-sm font-semibold text-[#F4F4F7]">Chưa có bản thu nào</p>
                <p className="mt-1 text-xs text-[#A1A1B5]">
                  Bấm nút &ldquo;Thu âm&rdquo; ở góc dưới bên phải để ghi lại giọng hát kèm hiệu
                  ứng Echo & Reverb!
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                {recordings.map((rec) => (
                  <div
                    key={rec.id}
                    className="flex flex-col gap-2 rounded-[12px] border border-[#272734] bg-[#1C1C24] p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-[#F4F4F7]">{rec.title}</p>
                        <p className="mt-0.5 font-mono text-[10px] text-[#6B6B80]">
                          {formatTime(rec.durationSec)} · {formatBytes(rec.sizeBytes)} ·{' '}
                          {new Date(rec.createdAt).toLocaleTimeString('vi-VN', {
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleDeleteRecording(rec.id)}
                        title="Xóa bản thu"
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] text-[#6B6B80] hover:bg-[#EF4444]/15 hover:text-[#EF4444] transition-colors cursor-pointer"
                      >
                        <Trash size={14} weight="bold" />
                      </button>
                    </div>
                    <audio
                      controls
                      src={rec.mediaUrl}
                      className="h-8 w-full accent-[#F43F5E]"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  )
}

function SongCard({
  song,
  onPlay,
  onQueue
}: {
  song: KaraokeSong
  onPlay: () => void
  onQueue: () => void
}) {
  return (
    <div className="flex items-center gap-2.5 rounded-[12px] border border-[#272734] bg-[#1C1C24] p-2 hover:border-[#373748] transition-colors">
      {song.thumbnail ? (
        <img
          src={song.thumbnail}
          alt={song.title}
          className="h-11 w-16 shrink-0 rounded-[8px] object-cover bg-[#0B0B0E]"
        />
      ) : (
        <div className="flex h-11 w-16 shrink-0 items-center justify-center rounded-[8px] bg-[#0B0B0E] border border-[#272734] text-[#F43F5E]">
          {song.sourceType === 'youtube' ? (
            <YoutubeLogo size={20} weight="fill" />
          ) : (
            <span className="font-mono text-[11px] font-bold">LRC</span>
          )}
        </div>
      )}

      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-bold text-[#F4F4F7]">{song.title}</p>
        <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#A1A1B5]">
          <span className="truncate">{song.artist}</span>
          {song.durationText && (
            <span className="shrink-0 font-mono text-[10px] text-[#6B6B80]">
              · {song.durationText}
            </span>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={onQueue}
          title="Thêm vào hàng chờ"
          className="flex h-7 w-7 items-center justify-center rounded-[8px] border border-[#272734] bg-[#141419] text-[#A1A1B5] hover:border-[#F43F5E] hover:text-white transition-colors cursor-pointer"
        >
          <Plus size={14} weight="bold" />
        </button>
        <button
          type="button"
          onClick={onPlay}
          title="Hát ngay"
          className="flex h-7 w-7 items-center justify-center rounded-[8px] bg-[#F43F5E] text-white hover:bg-[#E11D48] transition-colors cursor-pointer"
        >
          <Play size={13} weight="fill" />
        </button>
      </div>
    </div>
  )
}
