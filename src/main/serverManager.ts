import { app, utilityProcess } from 'electron'
import type { UtilityProcess } from 'electron'
import { join } from 'node:path'

let serverProcess: UtilityProcess | null = null
let isStopping = false

export function startServer(
  onUnexpectedExit: (code: number) => void
): Promise<void> {
  return new Promise((resolve, reject) => {
    if (serverProcess !== null) {
      reject(new Error('Серверный процесс уже существует'))
      return
    }

    const serverPath = app.isPackaged
      ? join(process.resourcesPath, 'server', 'dist', 'index.js')
      : join(app.getAppPath(), 'server', 'dist', 'index.js')

    const dataDirectory = app.isPackaged
      ? join(app.getPath('userData'), 'server-data')
      : join(app.getAppPath(), 'server', 'data')

    const child = utilityProcess.fork(serverPath, [], {
        env: {
            ...process.env,
            ENDLOCK_DATA_DIR: dataDirectory
        },
        serviceName: 'Endlock Server'
    })
    serverProcess = child
    let isReady = false
    isStopping = false
    const timeout = setTimeout(() => {
      reject(new Error('Превышено время ожидания запуска сервера'))
      child.kill()
    }, 10000)

    child.on('message', (message) => {
      if (message?.type === 'ready') {
        isReady = true
        clearTimeout(timeout)
        resolve()
      }

      if (message?.type === 'error') {
        clearTimeout(timeout)
        reject(new Error(message.message))
        child.kill()
      }
    })

    child.on('exit', (code) => {
      clearTimeout(timeout)
      serverProcess = null

      console.log(`Сервер завершился с кодом ${code}`)

      if (!isReady) {
        reject(new Error(`Сервер завершился с кодом ${code}`))
      } else if (!isStopping) {
        onUnexpectedExit(code)
      }
    })
  })
}

export function stopServer(): void {
  isStopping = true
  serverProcess?.kill()
}