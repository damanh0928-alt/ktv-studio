import { app, shell, BrowserWindow, ipcMain, dialog, session, protocol, net } from 'electron'
import { join, basename, extname } from 'path'
import { promises as fs } from 'fs'
import { pathToFileURL } from 'url'
import { electronApp, optimizer, is } from '@electron-toolkit/utils'

protocol.registerSchemesAsPrivileged([
  {
    scheme: 'ktv-media',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      stream: true,
      corsEnabled: true
    }
  }
])

interface YouTubeSearchResult {
  videoId: string
  title: string
  channel: string
  duration: string
  thumbnail: string
}

interface RecordingMeta {
  id: string
  filename: string
  title: string
  songTitle: string
  durationSec: number
  createdAt: number
  sizeBytes: number
  mediaUrl: string
}

let mainWindow: BrowserWindow | null = null

function getRecordingsDir(): string {
  return join(app.getPath('userData'), 'recordings')
}

async function ensureRecordingsDir(): Promise<string> {
  const dir = getRecordingsDir()
  await fs.mkdir(dir, { recursive: true })
  return dir
}

function toMediaUrl(filePath: string): string {
  return `ktv-media://local?path=${encodeURIComponent(filePath)}`
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1380,
    height: 860,
    minWidth: 1024,
    minHeight: 680,
    show: true,
    backgroundColor: '#0B0B0E',
    autoHideMenuBar: true,
    title: 'KTV Studio — Solo Karaoke',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      webviewTag: true
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow?.show()
    mainWindow?.focus()
  })

  mainWindow.on('enter-full-screen', () => {
    mainWindow?.webContents.send('app:fullscreen-changed', true)
  })

  mainWindow.on('leave-full-screen', () => {
    mainWindow?.webContents.send('app:fullscreen-changed', false)
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

async function searchYouTube(query: string): Promise<YouTubeSearchResult[]> {
  const cleanQuery = query.trim()
  if (!cleanQuery) return []

  const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(cleanQuery)}`
  const res = await fetch(url, {
    headers: {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36',
      'Accept-Language': 'vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7'
    }
  })

  if (!res.ok) {
    throw new Error(`YouTube search HTTP ${res.status}`)
  }

  const html = await res.text()
  const marker = 'var ytInitialData = '
  const startIdx = html.indexOf(marker)
  if (startIdx === -1) return []

  const jsonStart = startIdx + marker.length
  const endIdx = html.indexOf(';</script>', jsonStart)
  if (endIdx === -1) return []

  const data = JSON.parse(html.slice(jsonStart, endIdx))
  const results: YouTubeSearchResult[] = []

  const walk = (node: unknown): void => {
    if (!node || typeof node !== 'object' || results.length >= 14) return
    if (Array.isArray(node)) {
      for (const item of node) walk(item)
      return
    }
    const obj = node as Record<string, unknown>
    if (obj.videoRenderer && typeof obj.videoRenderer === 'object') {
      const vr = obj.videoRenderer as Record<string, unknown>
      const videoId = typeof vr.videoId === 'string' ? vr.videoId : ''
      if (videoId && !results.some((r) => r.videoId === videoId)) {
        const titleRuns = (vr.title as { runs?: Array<{ text?: string }> })?.runs
        const title = titleRuns?.map((r) => r.text ?? '').join('') || 'YouTube Video'
        const ownerRuns = (vr.ownerText as { runs?: Array<{ text?: string }> })?.runs
        const channel = ownerRuns?.map((r) => r.text ?? '').join('') || 'YouTube'
        const duration =
          (vr.lengthText as { simpleText?: string })?.simpleText ||
          (vr.lengthText as { runs?: Array<{ text?: string }> })?.runs
            ?.map((r) => r.text ?? '')
            .join('') ||
          ''
        const thumbs = (vr.thumbnail as { thumbnails?: Array<{ url?: string }> })?.thumbnails
        const thumbnail =
          thumbs && thumbs.length > 0
            ? thumbs[thumbs.length - 1].url || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`
            : `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`

        results.push({ videoId, title, channel, duration, thumbnail })
      }
    }
    for (const val of Object.values(obj)) {
      walk(val)
    }
  }

  walk(data)
  return results
}

app.whenReady().then(() => {
  electronApp.setAppUserModelId('com.ktvstudio.app')

  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  // Grant microphone & audio capture permissions automatically for the karaoke app
  session.defaultSession.setPermissionRequestHandler((_webContents, permission, callback) => {
    if (permission === 'media' || permission === 'fullscreen') {
      callback(true)
      return
    }
    callback(false)
  })

  // Ensure YouTube webview partition uses standard Chrome UA (no embed blocks!)
  const ytSession = session.fromPartition('persist:youtube')
  const cleanUa = ytSession
    .getUserAgent()
    .replace(/\s*Electron\/[^\s]+/g, '')
    .replace(/\s*ktv-studio\/[^\s]+/gi, '')
  ytSession.setUserAgent(cleanUa)

  // Ensure YouTube embeds always receive a valid Referer (prevents Error 153 in Electron)
  session.defaultSession.webRequest.onBeforeSendHeaders(
    { urls: ['*://*.youtube.com/*', '*://*.youtube-nocookie.com/*'] },
    (details, callback) => {
      const headers = { ...details.requestHeaders }
      if (!headers['Referer'] || headers['Referer'].startsWith('file://')) {
        headers['Referer'] = 'https://www.youtube.com/'
      }
      callback({ requestHeaders: headers })
    }
  )

  // Local media streaming protocol for user MP3s and saved recordings
  protocol.handle('ktv-media', async (request) => {
    const parsed = new URL(request.url)
    const targetPath = parsed.searchParams.get('path')
    if (!targetPath) {
      return new Response('Missing path', { status: 400 })
    }
    return net.fetch(pathToFileURL(targetPath).toString())
  })

  // IPC Handlers
  ipcMain.handle('app:toggle-fullscreen', () => {
    if (!mainWindow) return false
    const next = !mainWindow.isFullScreen()
    mainWindow.setFullScreen(next)
    return next
  })

  ipcMain.handle('app:get-fullscreen', () => {
    return mainWindow?.isFullScreen() ?? false
  })

  ipcMain.handle('youtube:search', async (_event, query: string) => {
    try {
      return await searchYouTube(query)
    } catch (err) {
      console.error('YouTube search error:', err)
      return []
    }
  })

  ipcMain.handle('dialog:pick-local-song', async () => {
    if (!mainWindow) return null
    const res = await dialog.showOpenDialog(mainWindow, {
      title: 'Chọn file nhạc / beat (MP3, WAV, M4A, OGG)',
      properties: ['openFile'],
      filters: [
        { name: 'Audio Files', extensions: ['mp3', 'wav', 'm4a', 'ogg', 'flac', 'webm'] }
      ]
    })
    if (res.canceled || res.filePaths.length === 0) return null
    const audioPath = res.filePaths[0]
    const rawName = basename(audioPath, extname(audioPath))

    // Auto-detect matching .lrc file in the same folder if it exists
    const autoLrcPath = audioPath.slice(0, audioPath.length - extname(audioPath).length) + '.lrc'
    let lrcText = ''
    try {
      lrcText = await fs.readFile(autoLrcPath, 'utf-8')
    } catch {
      // No sidecar .lrc found — optional
    }

    return {
      title: rawName,
      audioPath,
      mediaUrl: toMediaUrl(audioPath),
      lrcText
    }
  })

  ipcMain.handle('dialog:pick-lrc', async () => {
    if (!mainWindow) return null
    const res = await dialog.showOpenDialog(mainWindow, {
      title: 'Chọn file lời bài hát (.lrc)',
      properties: ['openFile'],
      filters: [{ name: 'LRC Lyrics', extensions: ['lrc', 'txt'] }]
    })
    if (res.canceled || res.filePaths.length === 0) return null
    const lrcPath = res.filePaths[0]
    const lrcText = await fs.readFile(lrcPath, 'utf-8')
    return {
      filename: basename(lrcPath),
      lrcText
    }
  })

  ipcMain.handle('recordings:list', async (): Promise<RecordingMeta[]> => {
    const dir = await ensureRecordingsDir()
    const files = await fs.readdir(dir)
    const metaFiles = files.filter((f) => f.endsWith('.json'))
    const items: RecordingMeta[] = []

    for (const mf of metaFiles) {
      try {
        const raw = await fs.readFile(join(dir, mf), 'utf-8')
        const parsed = JSON.parse(raw) as Omit<RecordingMeta, 'mediaUrl'>
        const audioPath = join(dir, parsed.filename)
        const stat = await fs.stat(audioPath)
        items.push({
          ...parsed,
          sizeBytes: stat.size,
          mediaUrl: toMediaUrl(audioPath)
        })
      } catch {
        // Ignore broken metadata entries
      }
    }

    return items.sort((a, b) => b.createdAt - a.createdAt)
  })

  ipcMain.handle(
    'recordings:save',
    async (
      _event,
      payload: { songTitle: string; durationSec: number; buffer: Uint8Array }
    ): Promise<RecordingMeta> => {
      const dir = await ensureRecordingsDir()
      const id = `rec_${Date.now()}`
      const safeName = payload.songTitle
        .replace(/[^\p{L}\p{N}\s_-]/gu, '')
        .trim()
        .slice(0, 48)
      const filename = `${id}_${safeName || 'karaoke'}.webm`
      const audioPath = join(dir, filename)

      await fs.writeFile(audioPath, Buffer.from(payload.buffer))

      const meta: Omit<RecordingMeta, 'mediaUrl'> = {
        id,
        filename,
        title: `${payload.songTitle || 'Bản thu Karaoke'}`,
        songTitle: payload.songTitle || 'Karaoke',
        durationSec: Math.max(1, Math.round(payload.durationSec)),
        createdAt: Date.now(),
        sizeBytes: payload.buffer.byteLength
      }

      await fs.writeFile(join(dir, `${id}.json`), JSON.stringify(meta, null, 2), 'utf-8')

      return {
        ...meta,
        mediaUrl: toMediaUrl(audioPath)
      }
    }
  )

  ipcMain.handle('recordings:delete', async (_event, id: string): Promise<boolean> => {
    const dir = await ensureRecordingsDir()
    const metaPath = join(dir, `${id}.json`)
    try {
      const raw = await fs.readFile(metaPath, 'utf-8')
      const parsed = JSON.parse(raw) as { filename: string }
      await fs.unlink(join(dir, parsed.filename)).catch(() => {})
      await fs.unlink(metaPath).catch(() => {})
      return true
    } catch {
      return false
    }
  })

  ipcMain.handle('recordings:open-folder', async () => {
    const dir = await ensureRecordingsDir()
    await shell.openPath(dir)
  })

  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})
