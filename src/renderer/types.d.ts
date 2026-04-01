// Extends the Window interface with the Electron preload API
import type { AppAPI } from '../preload/index'

declare global {
  interface Window {
    api: AppAPI
  }
}

export {}
