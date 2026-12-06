import type { Vector2 } from '../types/Vector2'
import type { ObstacleConfig } from './ObstacleConfig'
import { pickObstacleVariant } from './obstacleVariants'
import type { LevelTheme } from './obstacleVariants'

/** Параметры генерации размещения препятствий на карте. */
export interface GenerateObstaclesParams {
  worldWidth: number
  worldHeight: number
  count: number
  theme: LevelTheme
  playerSpawn: Vector2
  safeRadius: number
  borderPadding: number
}

function mulberry32(seed: number): () => number {
  let value = seed >>> 0
  return () => {
    value += 0x6d2b79f5
    let result = value
    result = Math.imul(result ^ (result >>> 15), result | 1)
    result ^= result + Math.imul(result ^ (result >>> 7), result | 61)
    return ((result ^ (result >>> 14)) >>> 0) / 4294967296
  }
}

/** Детерминированно генерирует препятствия с учётом свободной зоны и границ карты. */
export function generateObstacles(params: GenerateObstaclesParams, seed: number): ObstacleConfig[] {
  const random = mulberry32(seed)
  const obstacles: ObstacleConfig[] = []
  const attemptsPerObstacle = 80

  for (let index = 0; index < params.count; index += 1) {
    let accepted: ObstacleConfig | null = null

    for (let attempt = 0; attempt < attemptsPerObstacle; attempt += 1) {
      const position = {
        x: random() * params.worldWidth,
        y: random() * params.worldHeight
      }
      const variant = pickObstacleVariant(params.theme, position)
      const radius = variant.collisionRadius
      if (
        position.x < params.borderPadding + radius ||
        position.x > params.worldWidth - params.borderPadding - radius ||
        position.y < params.borderPadding + radius ||
        position.y > params.worldHeight - params.borderPadding - radius
      ) {
        continue
      }
      const distanceFromSpawn = Math.hypot(
        position.x - params.playerSpawn.x,
        position.y - params.playerSpawn.y
      )
      if (distanceFromSpawn < params.safeRadius + radius) {
        continue
      }

      const overlaps = obstacles.some((obstacle) => {
        const distance = Math.hypot(
          position.x - obstacle.position.x,
          position.y - obstacle.position.y
        )
        return distance < radius + obstacle.radius + 12
      })
      if (!overlaps) {
        accepted = { position, radius }
        break
      }
    }

    if (accepted) {
      obstacles.push(accepted)
    }
  }

  return obstacles
}
