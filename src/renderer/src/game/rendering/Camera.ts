import type { Vector2 } from '../types/Vector2'

/**
 * Определяет видимую область игрового мира.
 */
export class Camera {
  readonly position: Vector2 = {
    x: 0,
    y: 0
  }

  update(
    target: Vector2,
    viewportWidth: number,
    viewportHeight: number,
    worldWidth: number,
    worldHeight: number
  ): void {
    const maxX = Math.max(0, worldWidth - viewportWidth)
    const maxY = Math.max(0, worldHeight - viewportHeight)

    this.position.x = Math.max(
      0,
      Math.min(maxX, target.x - viewportWidth / 2)
    )

    this.position.y = Math.max(
      0,
      Math.min(maxY, target.y - viewportHeight / 2)
    )
  }

  worldToScreen(position: Vector2): Vector2 {
    return {
      x: position.x - this.position.x,
      y: position.y - this.position.y
    }
  }
}