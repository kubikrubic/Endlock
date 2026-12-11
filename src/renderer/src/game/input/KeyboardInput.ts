import type { Vector2 } from '../types/Vector2'

/**
 * Отслеживает состояние клавиатуры.
 */
export class KeyboardInput {
  private readonly pressedKeys = new Set<string>()

  constructor() {
    window.addEventListener('keydown', this.onKeyDown)
    window.addEventListener('keyup', this.onKeyUp)
    window.addEventListener('blur', this.onBlur)
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    this.pressedKeys.add(event.code)
  }

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    this.pressedKeys.delete(event.code)
  }

  private readonly onBlur = (): void => {
    this.clear()
  }

  isPressed(code: string): boolean {
    return this.pressedKeys.has(code)
  }

  getMovementDirection(): Vector2 {
    let x = 0
    let y = 0

    if (this.isPressed('KeyW') || this.isPressed('ArrowUp')) {
      y -= 1
    }

    if (this.isPressed('KeyS') || this.isPressed('ArrowDown')) {
      y += 1
    }

    if (this.isPressed('KeyA') || this.isPressed('ArrowLeft')) {
      x -= 1
    }

    if (this.isPressed('KeyD') || this.isPressed('ArrowRight')) {
      x += 1
    }

    const length = Math.hypot(x, y)

    if (length === 0) {
      return { x: 0, y: 0 }
    }

    return {
      x: x / length,
      y: y / length
    }
  }

  clear(): void {
    this.pressedKeys.clear()
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown)
    window.removeEventListener('keyup', this.onKeyUp)
    window.removeEventListener('blur', this.onBlur)

    this.clear()
  }
}
