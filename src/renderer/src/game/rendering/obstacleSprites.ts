import type { Entity } from '../entities/Entity'
import type { Vector2 } from '../types/Vector2'
import { getPaddedFrame } from './drawSprite'

interface ObstacleSpriteConfig {
  assetKey: string
  rect: { x: number; y: number; width: number; height: number }
  scale: number
}

const CULLING_PADDING = 4

export const OBSTACLE_SPRITES: Record<string, ObstacleSpriteConfig> = {
  'tree-0': { assetKey: 'env-trees', rect: { x: 2, y: 3, width: 83, height: 88 }, scale: 1.5 },
  'tree-1': { assetKey: 'env-trees', rect: { x: 117, y: 3, width: 96, height: 90 }, scale: 1.5 },
  'tree-2': { assetKey: 'env-trees', rect: { x: 247, y: 2, width: 70, height: 94 }, scale: 1.5 },
  'tree-3': { assetKey: 'env-trees', rect: { x: 378, y: 3, width: 36, height: 93 }, scale: 1.5 },
  'tree-4': { assetKey: 'env-trees', rect: { x: 486, y: 7, width: 49, height: 87 }, scale: 1.5 },
  'tree-5': { assetKey: 'env-trees', rect: { x: 590, y: 4, width: 52, height: 90 }, scale: 1.5 },
  'tree-6': { assetKey: 'env-trees', rect: { x: 709, y: 4, width: 50, height: 90 }, scale: 1.5 },
  'column-slim-0': {
    assetKey: 'env-dungeon-columns',
    rect: { x: 8, y: 72, width: 34, height: 67 },
    scale: 1
  },
  'column-slim-1': {
    assetKey: 'env-dungeon-columns',
    rect: { x: 50, y: 71, width: 34, height: 68 },
    scale: 1
  },
  'column-slim-2': {
    assetKey: 'env-dungeon-columns',
    rect: { x: 92, y: 90, width: 34, height: 49 },
    scale: 1
  },
  'column-slim-3': {
    assetKey: 'env-dungeon-columns',
    rect: { x: 134, y: 86, width: 34, height: 53 },
    scale: 1
  },
  'column-capital-0': {
    assetKey: 'env-dungeon-columns',
    rect: { x: 176, y: 53, width: 44, height: 86 },
    scale: 1
  },
  'column-capital-1': {
    assetKey: 'env-dungeon-columns',
    rect: { x: 228, y: 52, width: 44, height: 87 },
    scale: 1
  },
  'column-capital-2': {
    assetKey: 'env-dungeon-columns',
    rect: { x: 280, y: 77, width: 44, height: 62 },
    scale: 1
  },
  'column-capital-3': {
    assetKey: 'env-dungeon-columns',
    rect: { x: 332, y: 79, width: 44, height: 60 },
    scale: 1
  },
  'column-tall-0': {
    assetKey: 'env-dungeon-columns',
    rect: { x: 384, y: 9, width: 45, height: 130 },
    scale: 1
  },
  'column-tall-1': {
    assetKey: 'env-dungeon-columns',
    rect: { x: 437, y: 8, width: 44, height: 131 },
    scale: 1
  },
  'column-tall-2': {
    assetKey: 'env-dungeon-columns',
    rect: { x: 489, y: 47, width: 43, height: 92 },
    scale: 1
  }
}

/** Рисует спрайт препятствия с якорём в нижней середине прямоугольника. */
export function drawObstacleSprite(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement,
  config: ObstacleSpriteConfig,
  screenPosition: Vector2,
  obstacle: Entity,
  viewportWidth: number,
  viewportHeight: number
): void {
  const { rect, scale } = config
  const anchorX = Math.round(screenPosition.x)
  const anchorY = Math.round(screenPosition.y + obstacle.radius)
  const contentAnchorX = (rect.width * scale) / 2
  const contentAnchorY = rect.height * scale
  const drawWidth = rect.width * scale
  const drawHeight = rect.height * scale
  const left = anchorX - contentAnchorX
  const top = anchorY - contentAnchorY

  if (
    left + drawWidth < -CULLING_PADDING ||
    top + drawHeight < -CULLING_PADDING ||
    left > viewportWidth + CULLING_PADDING ||
    top > viewportHeight + CULLING_PADDING
  ) {
    return
  }

  const paddedFrame = getPaddedFrame(image, rect.x, rect.y, rect.width, rect.height)
  context.imageSmoothingEnabled = false
  context.save()
  context.translate(anchorX, anchorY)
  context.drawImage(
    paddedFrame,
    -contentAnchorX - 1 * scale,
    -contentAnchorY - 1 * scale,
    paddedFrame.width * scale,
    paddedFrame.height * scale
  )
  context.restore()
}
