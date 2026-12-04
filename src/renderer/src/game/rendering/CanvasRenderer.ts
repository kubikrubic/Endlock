import type { GameWorld } from '../core/GameWorld'
import type { Entity } from '../entities/Entity'
import { Camera } from './Camera'

import type { Viewport } from '../types/Viewport'

/**
 * Отвечает за отображение игрового мира.
 */
export class CanvasRenderer {
  private readonly context: CanvasRenderingContext2D
  private readonly camera = new Camera()

  constructor(private readonly canvas: HTMLCanvasElement) {
    const context = canvas.getContext('2d')

    if (context === null) {
      throw new Error('Не удалось получить контекст Canvas')
    }

    this.context = context
  }

  /**
 * Определяет видимую область с учётом размеров окна
 * и положения игрока.
 */
getViewport(world: GameWorld): Viewport {
  const width = Math.max(1, this.canvas.clientWidth)
  const height = Math.max(1, this.canvas.clientHeight)

  this.camera.update(
    world.player.position,
    width,
    height,
    world.width,
    world.height
  )

  return {
    x: this.camera.position.x,
    y: this.camera.position.y,
    width,
    height
  }
}

  render(world: GameWorld): void {
    this.resize()

    const width = this.canvas.width
    const height = this.canvas.height

    this.camera.update(
      world.player.position,
      width,
      height,
      world.width,
      world.height
    )

    this.context.clearRect(0, 0, width, height)

    this.drawBackground(world)

    for (const obstacle of world.obstacles) {
      this.drawEntity(obstacle, '#52634b')
    }

    for (const pickup of world.pickups) {
      this.drawEntity(
        pickup,
        pickup.pickupType === 'experience'
          ? '#a78bfa'
          : '#22c55e'
      )
    }

    for (const enemy of world.enemies) {
      this.drawEntity(
        enemy,
        enemy.isBoss ? '#9333ea' : '#ef4444'
      )
    }

    for (const projectile of world.projectiles) {
      this.drawEntity(
        projectile,
        projectile.ownerType === 'player'
          ? '#facc15'
          : '#fb923c'
      )
    }

    this.drawEntity(world.player, '#60a5fa')
  }

  private resize(): void {
    const width = Math.max(1, this.canvas.clientWidth)
    const height = Math.max(1, this.canvas.clientHeight)

    if (
      this.canvas.width !== width ||
      this.canvas.height !== height
    ) {
      this.canvas.width = width
      this.canvas.height = height
    }
  }

  private drawBackground(world: GameWorld): void {
    const ctx = this.context
    const width = this.canvas.width
    const height = this.canvas.height

    const cameraX = this.camera.position.x
    const cameraY = this.camera.position.y

    ctx.fillStyle = '#141414'
    ctx.fillRect(0, 0, width, height)

    ctx.save()

    ctx.translate(-cameraX, -cameraY)

    ctx.fillStyle = '#203629'
    ctx.fillRect(0, 0, world.width, world.height)

    const gridSize = 64

    const startX = Math.floor(cameraX / gridSize) * gridSize
    const startY = Math.floor(cameraY / gridSize) * gridSize

    const endX = Math.min(world.width, cameraX + width)
    const endY = Math.min(world.height, cameraY + height)

    ctx.strokeStyle = '#304b39'
    ctx.lineWidth = 1

    ctx.beginPath()

    for (let x = startX; x <= endX; x += gridSize) {
      ctx.moveTo(x, cameraY)
      ctx.lineTo(x, endY)
    }

    for (let y = startY; y <= endY; y += gridSize) {
      ctx.moveTo(cameraX, y)
      ctx.lineTo(endX, y)
    }

    ctx.stroke()

    ctx.strokeStyle = '#8aa58e'
    ctx.lineWidth = 4

    ctx.strokeRect(0, 0, world.width, world.height)

    ctx.restore()
  }

  private drawEntity(entity: Entity, color: string): void {
    if (!entity.active) {
      return
    }

    const position = this.camera.worldToScreen(entity.position)
    const radius = entity.radius

    // Не отрисовываем сущности за пределами экрана.
    if (
      position.x + radius < 0 ||
      position.y + radius < 0 ||
      position.x - radius > this.canvas.width ||
      position.y - radius > this.canvas.height
    ) {
      return
    }

    this.context.beginPath()

    this.context.arc(
      position.x,
      position.y,
      radius,
      0,
      Math.PI * 2
    )

    this.context.fillStyle = color
    this.context.fill()
  }

  clear(): void {
    this.context.clearRect(
      0,
      0,
      this.canvas.width,
      this.canvas.height
    )
  }
}