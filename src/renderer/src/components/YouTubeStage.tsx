import { useEffect, useRef, useState } from 'react'
import { ArrowSquareOut } from '@phosphor-icons/react'

interface YouTubeStageProps {
  videoId: string
  musicVolume: number
  isPlaying: boolean
  onEnded: () => void
  onPlayStateChange: (playing: boolean) => void
}

interface ElectronWebviewElement extends HTMLElement {
  src: string
  insertCSS: (css: string) => Promise<string>
  executeJavaScript: (code: string) => Promise<unknown>
  setAudioMuted: (muted: boolean) => void
}

const YOUTUBE_STAGE_CSS = `
  html, body {
    overflow: hidden !important;
    background: #000 !important;
    margin: 0 !important;
    padding: 0 !important;
  }
  ytd-masthead,
  #masthead-container,
  #secondary,
  #below,
  #related,
  #comments,
  tp-yt-app-drawer,
  ytd-mini-guide-renderer,
  ytd-consent-bump-v2-lightbox,
  ytd-popup-container,
  .ytp-pause-overlay,
  .ytp-endscreen-content,
  .ytp-ce-element {
    display: none !important;
  }
  #movie_player,
  .html5-video-player {
    position: fixed !important;
    inset: 0 !important;
    width: 100vw !important;
    height: 100vh !important;
    max-width: 100vw !important;
    max-height: 100vh !important;
    z-index: 999999 !important;
    background: #000 !important;
  }
  .html5-video-container,
  video.html5-main-video {
    width: 100vw !important;
    height: 100vh !important;
    left: 0 !important;
    top: 0 !important;
    object-fit: contain !important;
  }
`

export function YouTubeStage({
  videoId,
  musicVolume,
  onEnded,
  onPlayStateChange
}: YouTubeStageProps) {
  const webviewRef = useRef<ElectronWebviewElement | null>(null)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setReady(false)
    setFailed(false)

    const wv = webviewRef.current
    if (!wv) return

    const onDomReady = (): void => {
      void wv.insertCSS(YOUTUBE_STAGE_CSS)
      void wv.executeJavaScript(`
        (function() {
          const bindVideo = () => {
            const v = document.querySelector('video');
            if (!v) return false;
            if (!v.dataset.ktvBound) {
              v.dataset.ktvBound = '1';
              v.volume = ${Math.min(1, Math.max(0, musicVolume))};
              v.muted = false;
              v.addEventListener('ended', () => console.log('__KTV_YT_ENDED__'));
              v.addEventListener('play', () => console.log('__KTV_YT_PLAY__'));
              v.addEventListener('pause', () => console.log('__KTV_YT_PAUSE__'));
              v.play().catch(() => {});
            }
            return true;
          };
          if (!bindVideo()) {
            const iv = setInterval(() => {
              if (bindVideo()) clearInterval(iv);
            }, 350);
            setTimeout(() => clearInterval(iv), 12000);
          }
        })();
      `)
      setReady(true)
    }

    const onConsoleMessage = (e: Event): void => {
      const msg = (e as Event & { message?: string }).message
      if (msg === '__KTV_YT_ENDED__') onEnded()
      else if (msg === '__KTV_YT_PLAY__') onPlayStateChange(true)
      else if (msg === '__KTV_YT_PAUSE__') onPlayStateChange(false)
    }

    const onDidFailLoad = (e: Event): void => {
      const ev = e as Event & { isMainFrame?: boolean; errorCode?: number }
      // Ignore ERR_ABORTED (-3) during redirects
      if (ev.isMainFrame && ev.errorCode !== -3) {
        setFailed(true)
      }
    }

    wv.addEventListener('dom-ready', onDomReady)
    wv.addEventListener('console-message', onConsoleMessage)
    wv.addEventListener('did-fail-load', onDidFailLoad)

    return () => {
      wv.removeEventListener('dom-ready', onDomReady)
      wv.removeEventListener('console-message', onConsoleMessage)
      wv.removeEventListener('did-fail-load', onDidFailLoad)
    }
  }, [videoId])

  // Sync Music Volume slider to YouTube HTML5 video element
  useEffect(() => {
    const wv = webviewRef.current
    if (!wv || !ready) return
    const vol = Math.min(1, Math.max(0, musicVolume))
    void wv
      .executeJavaScript(
        `(() => { const v = document.querySelector('video'); if (v) { v.volume = ${vol}; v.muted = ${vol === 0}; } })();`
      )
      .catch(() => {})
  }, [musicVolume, ready])

  if (failed) {
    return (
      <div className="relative z-10 flex h-full w-full flex-col items-center justify-center gap-4 px-8 text-center">
        <p className="text-lg font-semibold text-[#F4F4F7]">
          Không thể tải video YouTube này
        </p>
        <p className="max-w-md text-sm text-[#A1A1B5]">
          Kiểm tra kết nối mạng hoặc thử chọn một phiên bản Karaoke khác trong Kho nhạc.
        </p>
        <a
          href={`https://www.youtube.com/watch?v=${videoId}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-2 rounded-[10px] bg-[#F43F5E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#E11D48] transition-colors"
        >
          <ArrowSquareOut size={16} weight="bold" />
          Mở trên YouTube
        </a>
      </div>
    )
  }

  return (
    <div className="relative z-10 h-full w-full bg-black">
      {!ready && (
        <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 bg-[#0B0B0E]/90">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#272734] border-t-[#F43F5E]" />
          <p className="text-xs font-medium text-[#A1A1B5]">Đang tải sân khấu YouTube...</p>
        </div>
      )}
      <webview
        key={videoId}
        ref={(el) => {
          webviewRef.current = el as ElectronWebviewElement | null
        }}
        src={`https://www.youtube.com/watch?v=${videoId}`}
        partition="persist:youtube"
        className="h-full w-full bg-black"
      />
    </div>
  )
}
