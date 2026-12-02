import type { Entity } from '../entities/Entity'
import type { Vector2 } from '../types/Vector2'
import type { SpriteSheetConfig } from './spriteSheets'

const CULLING_PADDING = 4

export type SpriteAnimation = 'idle' | 'move'

/** Рисует выбранный кадр листа, привязывая нижнюю середину тела к сущности. */
export function drawSprite(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement,
  config: SpriteSheetConfig,
  screenPosition: Vector2,
  entity: Pick<Entity, 'id' | 'radius'>,
  time: number,
  animation: SpriteAnimation,
  direction: 'left' | 'right',
  viewportWidth: number,
  viewportHeight: number
): void {
  const animationConfig = config.animations[animation]
  const frame = Math.floor(time * animationConfig.fps + entity.id * 3) % animationConfig.frames
  const sourceX = frame * config.frameWidth
  const sourceY = animationConfig.row * config.frameHeight
  const scale = config.scale
  const anchorX = screenPosition.x
  const anchorY = screenPosition.y + entity.radius
  const contentAnchorX = (config.contentBox.x + config.contentBox.width / 2) * scale
  const contentAnchorY = (config.contentBox.y + config.contentBox.height) * scale
  const drawX = -contentAnchorX
  const drawY = -contentAnchorY
  const drawWidth = config.frameWidth * scale
  const drawHeight = config.frameHeight * scale
  const mirrored = direction !== config.facing

  const left = mirrored ? anchorX - drawX - drawWidth : anchorX + drawX
  const right = mirrored ? anchorX - drawX : anchorX + drawX + drawWidth
  const top = anchorY + drawY
  const bottom = top + drawHeight

  if (
    right < -CULLING_PADDING ||
    bottom < -CULLING_PADDING ||
    left > viewportWidth + CULLING_PADDING ||
    top > viewportHeight + CULLING_PADDING
  ) {
    return
  }

  context.imageSmoothingEnabled = false
  context.save()
  context.translate(anchorX, anchorY)
  if (mirrored) {
    context.scale(-1, 1)
  }
  context.drawImage(
    image,
    sourceX,
    sourceY,
    config.frameWidth,
    config.frameHeight,
    drawX,
    drawY,
    drawWidth,
    drawHeight
  )
  context.restore()
}
