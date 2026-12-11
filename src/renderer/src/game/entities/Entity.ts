import type { Vector2 } from '../types/Vector2'

/**
 * Базовая сущность игрового мира.
 */
export interface Entity {
  readonly id: number
  position: Vector2
  radius: number
  active: boolean
}
