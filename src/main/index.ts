import { app, shell, BrowserWindow, ipcMain } from 'electron'
import { join } from 'path'
import { buildMenu } from './menu'

const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged

let mainWindow: BrowserWindow | null = null

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1600,
    height: 1000,
    minWidth: 900,
    minHeight: 600,
    show: false,
    autoHideMenuBar: false,
    backgroundColor: '#0f1117',
    titleBarStyle: 'default',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow!.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  if (isDev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
    mainWindow.webContents.openDevTools()
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }

  buildMenu(mainWindow)
}

app.whenReady().then(() => {
  // Set app user model ID for Windows notifications
  if (process.platform === 'win32') {
    app.setAppUserModelId('com.ravenswoodchips')
  }

  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

// IPC: open file dialog
ipcMain.handle('dialog:openFiles', async () => {
  const { dialog } = await import('electron')
  const result = await dialog.showOpenDialog(mainWindow!, {
    title: 'Open CSV Files',
    filters: [{ name: 'CSV Files', extensions: ['csv'] }],
    properties: ['openFile', 'multiSelections'],
  })
  return result
})

// IPC: save file dialog
ipcMain.handle('dialog:saveFile', async (_event, defaultName: string) => {
  const { dialog } = await import('electron')
  const result = await dialog.showSaveDialog(mainWindow!, {
    title: 'Save Project',
    defaultPath: defaultName,
    filters: [{ name: 'Ravenswood Project', extensions: ['rwchips'] }],
  })
  return result
})

// IPC: open project dialog
ipcMain.handle('dialog:openProject', async () => {
  const { dialog } = await import('electron')
  const result = await dialog.showOpenDialog(mainWindow!, {
    title: 'Open Project',
    filters: [{ name: 'Ravenswood Project', extensions: ['rwchips'] }],
    properties: ['openFile'],
  })
  return result
})

// IPC: read file contents
ipcMain.handle('fs:readFile', async (_event, filePath: string) => {
  const { readFile } = await import('fs/promises')
  try {
    const content = await readFile(filePath, 'utf-8')
    return { ok: true, content }
  } catch (err) {
    return { ok: false, error: String(err) }
  }
})

// IPC: write file contents
ipcMain.handle('fs:writeFile', async (_event, filePath: string, content: string) => {
  const { writeFile } = await import('fs/promises')
  try {
    await writeFile(filePath, content, 'utf-8')
    return { ok: true }
  } catch (err) {
    return { ok: false, error: String(err) }
  }
})
