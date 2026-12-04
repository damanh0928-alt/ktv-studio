import { useState } from 'react'
import {
  MicrophoneStage,
  MagnifyingGlass,
  SidebarSimple,
  CornersOut,
  CornersIn
} from '@phosphor-icons/react'
import { useKaraokeStore } from '../store/useKaraokeStore'

interface TopBarProps {
  onQuickSearch: (query: string) => void
}

export function TopBar({ onQuickSearch }: TopBarProps) {
  const { dockOpen, setDockOpen, isFullscreen } = useKaraokeStore()
  const [input, setInput] = useState('')

  const handleSubmit = (e: React.FormEvent): void => {
    e.preventDefault()
    if (!input.trim()) return
    onQuickSearch(input.trim())
    setInput('')
  }

  return (
    <header className="flex h-12 shrink-0 items-center justify-between gap-4 px-1">
      {/* Brand */}
      <div className="flex items-center gap-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[#F43F5E] text-white">
          <MicrophoneStage size={18} weight="fill" />
        </div>
        <div className="flex items-baseline gap-2">
          <span className="text-base font-bold tracking-tight text-[#F4F4F7]">KTV Studio</span>
          <span className="rounded-full border border-[#272734] bg-[#141419] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#A1A1B5]">
            DESKTOP
          </span>
        </div>
      </div>

      {/* Quick Global Search / YouTube URL Input */}
      <form onSubmit={handleSubmit} className="flex w-full max-w-md items-center gap-2">
        <div className="relative flex-1">
          <MagnifyingGlass
            size={15}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#6B6B80]"
          />
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Tìm bài Karaoke YouTube hoặc dán link YouTube..."
            className="h-9 w-full rounded-[10px] border border-[#272734] bg-[#141419] pl-9 pr-3 text-xs text-[#F4F4F7] placeholder:text-[#6B6B80] focus:border-[#F43F5E] focus:outline-none transition-colors"
          />
        </div>
      </form>

      {/* Window / View Actions */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => void window.ktvApi.toggleFullscreen()}
          className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[#272734] bg-[#141419] px-3 text-xs font-semibold text-[#F4F4F7] hover:border-[#F43F5E]/60 transition-colors cursor-pointer"
        >
          {isFullscreen ? <CornersIn size={15} weight="bold" /> : <CornersOut size={15} weight="bold" />}
          TV Mode
        </button>

        <button
          type="button"
          onClick={() => setDockOpen(!dockOpen)}
          title={dockOpen ? 'Ẩn bảng bên phải' : 'Hiện bảng bên phải'}
          className={`inline-flex h-9 items-center gap-1.5 rounded-[10px] border px-3 text-xs font-semibold transition-colors cursor-pointer ${
            dockOpen
              ? 'border-[#373748] bg-[#1C1C24] text-white'
              : 'border-[#272734] bg-[#141419] text-[#A1A1B5] hover:text-white'
          }`}
        >
          <SidebarSimple size={15} weight="bold" />
          Danh sách
        </button>
      </div>
    </header>
  )
}
