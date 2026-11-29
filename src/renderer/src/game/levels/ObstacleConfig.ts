import type { Vector2 } from '../types/Vector2'

/** Положение и радиус препятствия уровня. */
export interface ObstacleConfig {
  position: Vector2
  radius: number
}
