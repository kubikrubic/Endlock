import type { Entity } from '../entities/Entity'
import type { Vector2 } from '../types/Vector2'
import type { SpriteSheetConfig } from './spriteSheets'

const CULLING_PADDING = 4
const FRAME_PADDING = 1

const paddedFrames = new WeakMap<HTMLImageElement, Map<string, HTMLCanvasElement>>()
const tintedPaddedFrames = new WeakMap<HTMLImageElement, Map<string, HTMLCanvasElement>>()

function getFrameKey(
  sourceX: number,
  sourceY: number,
  frameWidth: number,
  frameHeight: number
): string {
  return `${sourceX}:${sourceY}:${frameWidth}:${frameHeight}`
}

export type SpriteAnimation = 'idle' | 'move' | 'attack' | 'death' | 'special'

export function getPaddedFrame(
  image: HTMLImageElement,
  sourceX: number,
  sourceY: number,
  frameWidth: number,
  frameHeight: number
): HTMLCanvasElement {
  let imageFrames = paddedFrames.get(image)
  if (!imageFrames) {
    imageFrames = new Map<string, HTMLCanvasElement>()
    paddedFrames.set(image, imageFrames)
  }

  const key = getFrameKey(sourceX, sourceY, frameWidth, frameHeight)
  const cachedFrame = imageFrames.get(key)
  if (cachedFrame) {
    return cachedFrame
  }

  const canvas = document.createElement('canvas')
  canvas.width = frameWidth + 2 * FRAME_PADDING
  canvas.height = frameHeight + 2 * FRAME_PADDING

  const frameContext = canvas.getContext('2d')
  if (!frameContext) {
    throw new Error('Не удалось создать Canvas для кадра спрайта')
  }

  frameContext.imageSmoothingEnabled = false
  frameContext.drawImage(
    image,
    sourceX,
    sourceY,
    frameWidth,
    frameHeight,
    FRAME_PADDING,
    FRAME_PADDING,
    frameWidth,
    frameHeight
  )

  imageFrames.set(key, canvas)
  return canvas
}

function getTintedPaddedFrame(
  image: HTMLImageElement,
  sourceX: number,
  sourceY: number,
  frameWidth: number,
  frameHeight: number
): HTMLCanvasElement {
  let imageFrames = tintedPaddedFrames.get(image)
  if (!imageFrames) {
    imageFrames = new Map<string, HTMLCanvasElement>()
    tintedPaddedFrames.set(image, imageFrames)
  }

  const key = getFrameKey(sourceX, sourceY, frameWidth, frameHeight)
  const cachedFrame = imageFrames.get(key)
  if (cachedFrame) {
    return cachedFrame
  }

  const sourceFrame = getPaddedFrame(image, sourceX, sourceY, frameWidth, frameHeight)
  const canvas = document.createElement('canvas')
  canvas.width = sourceFrame.width
  canvas.height = sourceFrame.height

  const frameContext = canvas.getContext('2d')
  if (!frameContext) {
    throw new Error('Не удалось создать Canvas для тонированного кадра спрайта')
  }

  frameContext.imageSmoothingEnabled = false
  frameContext.drawImage(sourceFrame, 0, 0)
  frameContext.globalCompositeOperation = 'source-atop'
  frameContext.fillStyle = 'rgba(248, 113, 113, 0.65)'
  frameContext.fillRect(0, 0, canvas.width, canvas.height)
  frameContext.globalCompositeOperation = 'source-over'

  imageFrames.set(key, canvas)
  return canvas
}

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
  viewportHeight: number,
  progress?: number,
  tint?: boolean
): void {
  const animationConfig = config.animations[animation]
  if (!animationConfig) {
    throw new Error(`Анимация "${animation}" отсутствует в конфигурации спрайта`)
  }
  const frame =
    (animation === 'attack' || animation === 'death' || animation === 'special') &&
    progress !== undefined
      ? Math.max(
          0,
          Math.min(animationConfig.frames - 1, Math.floor(progress * animationConfig.frames))
        )
      : Math.floor(time * animationConfig.fps + entity.id * 3) % animationConfig.frames
  const sourceX = frame * config.frameWidth
  const sourceY = animationConfig.row * config.frameHeight
  const scale = config.scale
  const anchorX = Math.round(screenPosition.x)
  const anchorY = Math.round(screenPosition.y + entity.radius)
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
  const paddedFrame = tint
    ? getTintedPaddedFrame(image, sourceX, sourceY, config.frameWidth, config.frameHeight)
    : getPaddedFrame(image, sourceX, sourceY, config.frameWidth, config.frameHeight)
  context.drawImage(
    paddedFrame,
    drawX - FRAME_PADDING * scale,
    drawY - FRAME_PADDING * scale,
    paddedFrame.width * scale,
    paddedFrame.height * scale
  )
  context.restore()
}
