import { ElectronAPI } from '@electron-toolkit/preload'

declare global {
  interface Window {
    electron: ElectronAPI

    api: {
      minimizeWindow: () => void
      closeWindow: () => void
    }
  }
}
