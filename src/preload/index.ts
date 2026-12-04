import { contextBridge, ipcRenderer } from 'electron'

const ktvApi = {
  toggleFullscreen: (): Promise<boolean> => ipcRenderer.invoke('app:toggle-fullscreen'),
  getFullscreen: (): Promise<boolean> => ipcRenderer.invoke('app:get-fullscreen'),
  onFullscreenChanged: (cb: (isFullscreen: boolean) => void): (() => void) => {
    const handler = (_event: Electron.IpcRendererEvent, state: boolean): void => cb(state)
    ipcRenderer.on('app:fullscreen-changed', handler)
    return () => ipcRenderer.removeListener('app:fullscreen-changed', handler)
  },
  searchYouTube: (query: string) => ipcRenderer.invoke('youtube:search', query),
  pickLocalSong: () => ipcRenderer.invoke('dialog:pick-local-song'),
  pickLrcFile: () => ipcRenderer.invoke('dialog:pick-lrc'),
  listRecordings: () => ipcRenderer.invoke('recordings:list'),
  saveRecording: (payload: { songTitle: string; durationSec: number; buffer: Uint8Array }) =>
    ipcRenderer.invoke('recordings:save', payload),
  deleteRecording: (id: string) => ipcRenderer.invoke('recordings:delete', id),
  openRecordingsFolder: () => ipcRenderer.invoke('recordings:open-folder')
}

contextBridge.exposeInMainWorld('ktvApi', ktvApi)
