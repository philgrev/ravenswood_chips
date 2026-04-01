import { contextBridge, ipcRenderer } from 'electron'

// Expose a safe API to the renderer via window.api
const api = {
  // File dialogs
  openFiles: (): Promise<Electron.OpenDialogReturnValue> =>
    ipcRenderer.invoke('dialog:openFiles'),
  saveFile: (defaultName: string): Promise<Electron.SaveDialogReturnValue> =>
    ipcRenderer.invoke('dialog:saveFile', defaultName),
  openProject: (): Promise<Electron.OpenDialogReturnValue> =>
    ipcRenderer.invoke('dialog:openProject'),

  // File system
  readFile: (filePath: string): Promise<{ ok: boolean; content?: string; error?: string }> =>
    ipcRenderer.invoke('fs:readFile', filePath),
  writeFile: (filePath: string, content: string): Promise<{ ok: boolean; error?: string }> =>
    ipcRenderer.invoke('fs:writeFile', filePath, content),

  // Menu events → renderer
  onMenuEvent: (channel: string, callback: () => void) => {
    ipcRenderer.on(channel, callback)
    // Return cleanup function
    return () => ipcRenderer.removeListener(channel, callback)
  },
}

contextBridge.exposeInMainWorld('api', api)

// Type augmentation lives in renderer/types.d.ts
export type AppAPI = typeof api
