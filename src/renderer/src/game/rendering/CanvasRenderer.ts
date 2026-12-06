import type { GameWorld } from '../core/GameWorld'
import type { Entity } from '../entities/Entity'
import type { Enemy } from '../entities/Enemy'
import type { Player } from '../entities/Player'
import { Camera } from './Camera'
import type { Viewport } from '../types/Viewport'

type RenderableItem =
  | { kind: 'obstacle'; y: number; entity: Entity }
  | { kind: 'pickup'; y: number; entity: Entity; color: string }
  | { kind: 'enemy'; y: number; enemy: Enemy; fallbackColor: string }
  | { kind: 'projectile'; y: number; entity: Entity; color: string }
  | { kind: 'player'; y: number; player: Player }

/**
 * Отвечает за отображение игрового мира.
 */
export class CanvasRenderer {
  private readonly context: CanvasRenderingContext2D
  private readonly camera = new Camera()
  private readonly imageCache = new Map<string, HTMLImageElement>()

  /** Масштаб камеры: > 1 приближает мир, < 1 отдаляет. */
  private zoom = 1.25

  constructor(private readonly canvas: HTMLCanvasElement) {
    const context = canvas.getContext('2d')

    if (context === null) {
      throw new Error('Не удалось получить контекст Canvas')
    }

    this.context = context
  }

  setZoom(zoom: number): void {
    this.zoom = Math.max(0.5, Math.min(3, zoom))
  }

  getZoom(): number {
    return this.zoom
  }

  /**
   * Определяет видимую область с учётом размеров окна,
   * масштаба камеры и положения игрока.
   */
  getViewport(world: GameWorld): Viewport {
    const viewWidth = Math.max(1, this.canvas.clientWidth) / this.zoom
    const viewHeight = Math.max(1, this.canvas.clientHeight) / this.zoom

    this.camera.update(
      world.player.position,
      viewWidth,
      viewHeight,
      world.width,
      world.height
    )

    return {
      x: this.camera.position.x,
      y: this.camera.position.y,
      width: viewWidth,
      height: viewHeight
    }
  }

  private worldToZoomedScreen(worldPos: { x: number; y: number }): { x: number; y: number } {
    const screen = this.camera.worldToScreen(worldPos)
    return {
      x: Math.round(screen.x * this.zoom),
      y: Math.round(screen.y * this.zoom)
    }
  }

  render(world: GameWorld): void {
    this.resize()

    const width = this.canvas.width
    const height = this.canvas.height
    const viewWidth = width / this.zoom
    const viewHeight = height / this.zoom

    this.camera.update(
      world.player.position,
      viewWidth,
      viewHeight,
      world.width,
      world.height
    )

    this.context.imageSmoothingEnabled = false
    this.context.clearRect(0, 0, width, height)

    this.drawBackground(world)

    const items: RenderableItem[] = []

    for (const obstacle of world.obstacles) {
      if (obstacle.active) {
        items.push({ kind: 'obstacle', y: obstacle.position.y, entity: obstacle })
      }
    }

    for (const pickup of world.pickups) {
      if (pickup.active) {
        items.push({
          kind: 'pickup',
          y: pickup.position.y,
          entity: pickup,
          color: pickup.pickupType === 'experience' ? '#a78bfa' : '#22c55e'
        })
      }
    }

    for (const enemy of world.enemies) {
      if (enemy.active) {
        items.push({
          kind: 'enemy',
          y: enemy.position.y,
          enemy,
          fallbackColor: enemy.isBoss ? '#9333ea' : '#ef4444'
        })
      }
    }

    for (const projectile of world.projectiles) {
      if (projectile.active) {
        items.push({
          kind: 'projectile',
          y: projectile.position.y,
          entity: projectile,
          color: projectile.ownerType === 'player' ? '#facc15' : '#fb923c'
        })
      }
    }

    if (world.player.active) {
      items.push({ kind: 'player', y: world.player.position.y, player: world.player })
    }

    items.sort((a, b) => a.y - b.y)

    for (const item of items) {
      switch (item.kind) {
        case 'obstacle':
          this.drawObstacle(item.entity, '#52634b')
          break
        case 'pickup':
          this.drawCircleEntity(item.entity, item.color)
          break
        case 'enemy':
          this.drawEnemy(item.enemy, item.fallbackColor)
          break
        case 'projectile':
          this.drawCircleEntity(item.entity, item.color)
          break
        case 'player':
          this.drawPlayer(item.player, '#60a5fa')
          break
      }
    }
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

    const camX = Math.round(this.camera.position.x * this.zoom)
    const camY = Math.round(this.camera.position.y * this.zoom)
    const worldW = Math.round(world.width * this.zoom)
    const worldH = Math.round(world.height * this.zoom)

    ctx.fillStyle = '#141414'
    ctx.fillRect(0, 0, width, height)

    ctx.save()
    ctx.translate(-camX, -camY)

    ctx.fillStyle = '#203629'
    ctx.fillRect(0, 0, worldW, worldH)

    const floorSprite = this.getSprite('/assets/sprites/environment/floor.png')
    const baseTileSize = 64

    if (floorSprite) {
      const startCol = Math.max(0, Math.floor((camX / this.zoom) / baseTileSize))
      const startRow = Math.max(0, Math.floor((camY / this.zoom) / baseTileSize))
      const endCol = Math.min(
        Math.ceil(world.width / baseTileSize) - 1,
        Math.ceil(((camX + width) / this.zoom) / baseTileSize)
      )
      const endRow = Math.min(
        Math.ceil(world.height / baseTileSize) - 1,
        Math.ceil(((camY + height) / this.zoom) / baseTileSize)
      )

      for (let row = startRow; row <= endRow; row++) {
        const y0 = Math.round(row * baseTileSize * this.zoom)
        const y1 = Math.round((row + 1) * baseTileSize * this.zoom)
        const tileH = Math.max(1, y1 - y0)

        for (let col = startCol; col <= endCol; col++) {
          const x0 = Math.round(col * baseTileSize * this.zoom)
          const x1 = Math.round((col + 1) * baseTileSize * this.zoom)
          const tileW = Math.max(1, x1 - x0)

          ctx.drawImage(floorSprite, x0, y0, tileW, tileH)
        }
      }
    } else {
      const gridSize = Math.max(1, Math.round(baseTileSize * this.zoom))
      const startX = Math.floor(camX / gridSize) * gridSize
      const startY = Math.floor(camY / gridSize) * gridSize
      const endX = Math.min(worldW, camX + width)
      const endY = Math.min(worldH, camY + height)

      ctx.strokeStyle = '#304b39'
      ctx.lineWidth = 1
      ctx.beginPath()

      for (let x = startX; x <= endX; x += gridSize) {
        ctx.moveTo(x, camY)
        ctx.lineTo(x, endY)
      }

      for (let y = startY; y <= endY; y += gridSize) {
        ctx.moveTo(camX, y)
        ctx.lineTo(endX, y)
      }

      ctx.stroke()
    }

    ctx.strokeStyle = '#8aa58e'
    ctx.lineWidth = 4
    ctx.strokeRect(0, 0, worldW, worldH)

    ctx.restore()
  }

  private getSprite(path: string): HTMLImageElement | null {
    const cached = this.imageCache.get(path)
    if (cached) {
      return cached.complete && cached.naturalWidth > 0 ? cached : null
    }

    const img = new Image()
    img.src = path
    this.imageCache.set(path, img)
    return null
  }

  private isOutsideScreen(
    screenX: number,
    screenY: number,
    padding: number
  ): boolean {
    return (
      screenX + padding < 0 ||
      screenY + padding < 0 ||
      screenX - padding > this.canvas.width ||
      screenY - padding > this.canvas.height
    )
  }

  private drawObstacle(obstacle: Entity, fallbackColor: string): void {
    const position = this.worldToZoomedScreen(obstacle.position)
    const drawSize = Math.round(obstacle.radius * 2.8 * this.zoom)

    if (this.isOutsideScreen(position.x, position.y, drawSize)) {
      return
    }

    const treesSheet = this.getSprite('/assets/sprites/environment/trees1.png')
    if (treesSheet) {
      const cols = 7
      const frameWidth = treesSheet.naturalWidth / cols
      const frameHeight = treesSheet.naturalHeight
      const variantIndex = Math.abs(obstacle.id) % cols

      this.context.drawImage(
        treesSheet,
        variantIndex * frameWidth,
        0,
        frameWidth,
        frameHeight,
        Math.round(position.x - drawSize / 2),
        Math.round(position.y - drawSize * 0.75),
        drawSize,
        drawSize
      )
      return
    }

    this.drawCircleEntity(obstacle, fallbackColor)
  }

  private resolveCharacterSprite(player: Player): HTMLImageElement | null {
    const candidateIds: string[] = []
    const maybeCharacterId = (player as { characterId?: string }).characterId
    if (maybeCharacterId) {
      candidateIds.push(maybeCharacterId)
    }

    const weaponId = player.weapons[0]?.id ?? ''
    if (weaponId.includes('wizard')) candidateIds.push('wizard_1')
    if (weaponId.includes('ranger')) candidateIds.push('ranger_1')
    if (weaponId.includes('warrior')) candidateIds.push('warrior_1')
    if (weaponId.includes('cleric')) candidateIds.push('cleric_1')
    if (weaponId.includes('rogue')) candidateIds.push('rogue_1')

    candidateIds.push('ranger_1')

    for (const id of candidateIds) {
      const sprite = this.getSprite(`/assets/sprites/characters/${id}.png`)
      if (sprite) {
        return sprite
      }
    }

    return null
  }

  private drawPlayer(player: Player, fallbackColor: string): void {
    const position = this.worldToZoomedScreen(player.position)
    const drawSize = Math.round(player.radius * 2.8 * this.zoom)

    if (this.isOutsideScreen(position.x, position.y, drawSize)) {
      return
    }

    const sheet = this.resolveCharacterSprite(player)
    if (sheet) {
      const cols = 10
      const rows = 5
      const frameWidth = sheet.naturalWidth / cols
      const frameHeight = sheet.naturalHeight / rows
      const isMoving = Math.hypot(player.velocity.x, player.velocity.y) > 2
      const col = isMoving ? Math.floor(performance.now() / 120) % cols : 0
      const row = isMoving ? 2 : 0

      this.context.save()
      if (player.velocity.x < -1) {
        this.context.translate(position.x, position.y)
        this.context.scale(-1, 1)
        this.context.drawImage(
          sheet,
          col * frameWidth,
          row * frameHeight,
          frameWidth,
          frameHeight,
          Math.round(-drawSize / 2),
          Math.round(-drawSize / 2),
          drawSize,
          drawSize
        )
      } else {
        this.context.drawImage(
          sheet,
          col * frameWidth,
          row * frameHeight,
          frameWidth,
          frameHeight,
          Math.round(position.x - drawSize / 2),
          Math.round(position.y - drawSize / 2),
          drawSize,
          drawSize
        )
      }
      this.context.restore()
      return
    }

    this.drawCircleEntity(player, fallbackColor)
  }

  private resolveEnemySprite(enemy: Enemy): HTMLImageElement | null {
    const direct = this.getSprite(`/assets/sprites/enemies/${enemy.enemyType}.png`)
    if (direct) {
      return direct
    }

    const fallbackMap: Record<string, string> = {
      orc: 'orc_1',
      slime: 'slime_1',
      ranger: 'ranger_1',
      wizard: 'wizard_1'
    }
    const mapped = fallbackMap[enemy.enemyType]
    if (mapped) {
      return this.getSprite(`/assets/sprites/enemies/${mapped}.png`)
    }

    return null
  }

  private drawEnemy(enemy: Enemy, fallbackColor: string): void {
    const position = this.worldToZoomedScreen(enemy.position)
    const drawSize = Math.round((enemy.isBoss ? enemy.radius * 3.2 : enemy.radius * 2.6) * this.zoom)

    if (this.isOutsideScreen(position.x, position.y, drawSize)) {
      return
    }

    const sheet = this.resolveEnemySprite(enemy)
    if (sheet) {
      const cols = 10
      const rows = 5
      const frameWidth = sheet.naturalWidth / cols
      const frameHeight = sheet.naturalHeight / rows
      const col = Math.floor(performance.now() / 120) % cols
      const row = 2

      this.context.save()
      if (enemy.velocity.x < -1) {
        this.context.translate(position.x, position.y)
        this.context.scale(-1, 1)
        this.context.drawImage(
          sheet,
          col * frameWidth,
          row * frameHeight,
          frameWidth,
          frameHeight,
          Math.round(-drawSize / 2),
          Math.round(-drawSize / 2),
          drawSize,
          drawSize
        )
      } else {
        this.context.drawImage(
          sheet,
          col * frameWidth,
          row * frameHeight,
          frameWidth,
          frameHeight,
          Math.round(position.x - drawSize / 2),
          Math.round(position.y - drawSize / 2),
          drawSize,
          drawSize
        )
      }
      this.context.restore()
      return
    }

    this.drawCircleEntity(enemy, fallbackColor)
  }

  private drawCircleEntity(entity: Entity, color: string): void {
    const position = this.worldToZoomedScreen(entity.position)
    const radius = Math.max(1, Math.round(entity.radius * this.zoom))

    if (this.isOutsideScreen(position.x, position.y, radius)) {
      return
    }

    this.context.beginPath()
    this.context.arc(position.x, position.y, radius, 0, Math.PI * 2)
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