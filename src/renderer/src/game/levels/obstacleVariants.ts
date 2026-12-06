import type { LevelConfig } from './LevelConfig'

export type LevelTheme = LevelConfig['theme']

export interface ObstacleVariant {
  id: string
  collisionRadius: number
  weight: number
}

export const OBSTACLE_VARIANTS: Record<LevelTheme, ObstacleVariant[]> = {
  forest: [
    { id: 'tree-0', collisionRadius: 20, weight: 1 },
    { id: 'tree-1', collisionRadius: 18, weight: 1 },
    { id: 'tree-2', collisionRadius: 14, weight: 1 },
    { id: 'tree-3', collisionRadius: 10, weight: 1 },
    { id: 'tree-4', collisionRadius: 10, weight: 1 },
    { id: 'tree-5', collisionRadius: 10, weight: 1 },
    { id: 'tree-6', collisionRadius: 10, weight: 1 }
  ],
  dungeon: [
    { id: 'column-slim-0', collisionRadius: 15, weight: 1 },
    { id: 'column-slim-1', collisionRadius: 15, weight: 1 },
    { id: 'column-slim-2', collisionRadius: 15, weight: 1 },
    { id: 'column-slim-3', collisionRadius: 15, weight: 1 },
    { id: 'column-capital-0', collisionRadius: 19, weight: 1 },
    { id: 'column-capital-1', collisionRadius: 19, weight: 1 },
    { id: 'column-capital-2', collisionRadius: 19, weight: 1 },
    { id: 'column-capital-3', collisionRadius: 19, weight: 1 },
    { id: 'column-tall-0', collisionRadius: 19, weight: 1 },
    { id: 'column-tall-1', collisionRadius: 19, weight: 1 },
    { id: 'column-tall-2', collisionRadius: 19, weight: 1 }
  ]
}

/** Выбирает вариант препятствия детерминированно по координатам. */
export function pickObstacleVariant(
  theme: LevelTheme,
  position: { x: number; y: number }
): ObstacleVariant {
  const x = Math.floor(position.x)
  const y = Math.floor(position.y)
  let hash = Math.imul(x ^ 0x9e3779b9, 0x85ebca6b)
  hash = Math.imul(hash ^ y ^ 0xc2b2ae35, 0xc2b2ae35)
  hash ^= hash >>> 16
  const normalized = (hash >>> 0) / 4294967296

  const variants = OBSTACLE_VARIANTS[theme]
  const totalWeight = variants.reduce((sum, variant) => sum + variant.weight, 0)
  let remaining = normalized * totalWeight
  for (const variant of variants) {
    if (remaining < variant.weight) {
      return variant
    }
    remaining -= variant.weight
  }
  return variants[variants.length - 1]
}
