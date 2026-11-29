export type FrameCallback = (deltaTime: number) => void

/**
 * Управляет циклическим обновлением игровой симуляции.
 */
export class GameLoop {
  private frameId: number | null = null
  private previousTime: number | null = null
  private running = false

  private readonly maxDeltaTime = 0.05

  constructor(private readonly onFrame: FrameCallback) {}

  start(): void {
    if (this.running) {
      return
    }

    this.running = true
    this.previousTime = null

    this.frameId = requestAnimationFrame(this.tick)
  }

  stop(): void {
    this.running = false

    if (this.frameId !== null) {
      cancelAnimationFrame(this.frameId)
    }

    this.frameId = null
    this.previousTime = null
  }

  private readonly tick = (currentTime: number): void => {
    if (!this.running) {
      return
    }

    this.frameId = null

    if (this.previousTime !== null) {
      const deltaTime = Math.min(
        (currentTime - this.previousTime) / 1000,
        this.maxDeltaTime
      )

      this.previousTime = currentTime
      this.onFrame(deltaTime)
    } else {
      this.previousTime = currentTime
    }

    if (this.running && this.frameId === null) {
      this.frameId = requestAnimationFrame(this.tick)
    }
  }
}