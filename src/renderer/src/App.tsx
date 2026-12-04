import { useEffect, useState } from 'react'
import { useKaraokeStore } from './store/useKaraokeStore'
import { TopBar } from './components/TopBar'
import { KaraokeStage } from './components/KaraokeStage'
import { StudioDock } from './components/StudioDock'
import { VocalConsole } from './components/VocalConsole'

export function App() {
  const { isFullscreen, dockOpen, toast, setIsFullscreen, setRecordings, setActiveTab } =
    useKaraokeStore()
  const [pendingSearch, setPendingSearch] = useState('')

  useEffect(() => {
    void window.ktvApi.getFullscreen().then(setIsFullscreen)
    const unsub = window.ktvApi.onFullscreenChanged(setIsFullscreen)
    void window.ktvApi.listRecordings().then(setRecordings)

    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'F11') {
        e.preventDefault()
        void window.ktvApi.toggleFullscreen()
      } else if (e.key === 'Escape' && useKaraokeStore.getState().isFullscreen) {
        void window.ktvApi.toggleFullscreen()
      }
    }
    window.addEventListener('keydown', onKeyDown)

    return () => {
      unsub()
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  const handleQuickSearch = (query: string): void => {
    setActiveTab('catalog')
    setPendingSearch(query)
  }

  return (
    <div
      className={`flex h-screen w-screen flex-col bg-[#0B0B0E] text-[#F4F4F7] ${
        isFullscreen ? 'p-2 gap-2' : 'p-3 gap-3'
      }`}
    >
      {/* Hide top header in Fullscreen TV Mode for maximum stage immersion */}
      {!isFullscreen && <TopBar onQuickSearch={handleQuickSearch} />}

      {/* Main Stage + Studio Dock */}
      <main className="flex min-h-0 flex-1 gap-3">
        <KaraokeStage />
        {!isFullscreen && dockOpen && (
          <StudioDock
            externalSearchQuery={pendingSearch}
            onSearchConsumed={() => setPendingSearch('')}
          />
        )}
      </main>

      {/* Bottom Vocal Console Strip */}
      <VocalConsole />

      {/* Toast Notification */}
      {toast && (
        <div className="pointer-events-none fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-full border border-[#373748] bg-[#1C1C24]/95 px-4 py-2 text-xs font-semibold text-white shadow-2xl backdrop-blur-md">
          {toast}
        </div>
      )}
    </div>
  )
}

export default App
