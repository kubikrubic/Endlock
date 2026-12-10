import type { GameWorld } from '../core/GameWorld'
import type { Entity } from '../entities/Entity'
import type { Enemy } from '../entities/Enemy'
import type { Vector2 } from '../types/Vector2'
import { Camera } from './Camera'
import { getEnemyDefinition } from '../levels/enemyDefinitions'
import { GAME_SPRITE_URLS } from '../../assets/game/manifest'
import { SpriteLibrary } from './SpriteLibrary'
import { drawSprite, getPaddedFrame } from './drawSprite'
import { PLAYER_SPRITE_KEY, SPRITE_SHEETS } from './spriteSheets'
import { getEnemyAttack } from '../systems/enemyAttackState'
import { getProjectileStyle } from '../effects/projectileStyle'
import { drawBossAura, drawDebris, drawGroundEffects, drawProjectileImpacts } from './drawEffects'
import { getWorldEffects } from '../effects/worldEffects'
import type { LevelTheme } from '../levels/obstacleVariants'
import { pickObstacleVariant } from '../levels/obstacleVariants'
import { OBSTACLE_SPRITES, drawObstacleSprite } from './obstacleSprites'
import { PROJECTILE_SPRITES } from './projectileSprites'

const DEBUG_DRAW_HITBOXES = false

import type { Viewport } from '../types/Viewport'

/**
 * Отвечает за отображение игрового мира.
 */
export class CanvasRenderer {
  private readonly context: CanvasRenderingContext2D
  private readonly camera = new Camera()
  private readonly spriteLibrary: SpriteLibrary
  private readonly enemySpriteKeys = new Map<string, string | null>()
  private readonly obstacleVariantIds = new Map<number, string>()
  private obstacleDrawOrder: Entity[] | null = null
  private obstacleDrawSource: Entity[] | null = null
  private theme: LevelTheme | null = null
  private playerFacing: 'left' | 'right' = 'right'

  constructor(private readonly canvas: HTMLCanvasElement) {
    const context = canvas.getContext('2d')

    if (context === null) {
      throw new Error('Не удалось получить контекст Canvas')
    }

    this.context = context
    this.spriteLibrary = new SpriteLibrary(GAME_SPRITE_URLS)
  }

  public setTheme(theme: LevelTheme): void {
    this.theme = theme
    this.obstacleVariantIds.clear()
    this.obstacleDrawOrder = null
    this.obstacleDrawSource = null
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
    this.context.imageSmoothingEnabled = false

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

    if (this.obstacleDrawSource !== world.obstacles) {
      this.obstacleDrawSource = world.obstacles
      this.obstacleDrawOrder = [...world.obstacles].sort(
        (first, second) => first.position.y - second.position.y
      )
    }

    for (const obstacle of this.obstacleDrawOrder ?? world.obstacles) {
      this.drawObstacle(obstacle)
    }

    for (const pickup of world.pickups) {
      this.drawEntity(
        pickup,
        pickup.pickupType === 'experience'
          ? '#a78bfa'
          : '#22c55e'
      )
    }

    drawGroundEffects(
      this.context,
      world,
      (position) => this.camera.worldToScreen(position)
    )

    drawBossAura(
      this.context,
      world,
      (position) => this.camera.worldToScreen(position)
    )

    this.drawDeathEffects(world)

    for (const enemy of world.enemies) {
      this.drawEnemy(enemy, world)
    }

    for (const projectile of world.projectiles) {
      const style = getProjectileStyle(projectile)
      const sprite = style?.sprite ? PROJECTILE_SPRITES[style.sprite] : undefined
      const image = sprite ? this.spriteLibrary.get(sprite.assetKey) : null
      if (sprite && image) {
        const position = this.camera.worldToScreen(projectile.position)
        const frameIndex =
          Math.floor(world.elapsedTime * sprite.flight.fps + projectile.id) %
          sprite.flight.frames.length
        const frame = sprite.flight.frames[frameIndex]
        const screenX = Math.round(position.x)
        const screenY = Math.round(position.y)
        const drawWidth = (sprite.frameWidth + 2) * sprite.scale
        const drawHeight = (sprite.frameHeight + 2) * sprite.scale
        const left = -(sprite.pivotX + 1) * sprite.scale
        const top = -(sprite.pivotY + 1) * sprite.scale
        const right = left + drawWidth
        const bottom = top + drawHeight
        const cullingRadius = Math.max(
          Math.hypot(left, top),
          Math.hypot(right, top),
          Math.hypot(left, bottom),
          Math.hypot(right, bottom)
        )
        if (
          screenX + cullingRadius >= 0 &&
          screenY + cullingRadius >= 0 &&
          screenX - cullingRadius <= this.canvas.width &&
          screenY - cullingRadius <= this.canvas.height
        ) {
          const angle =
            sprite.rotation === 'velocity'
              ? Math.atan2(projectile.velocity.y, projectile.velocity.x)
              : world.elapsedTime * (sprite.spinSpeed ?? 0) + projectile.id * 1.3
          const paddedFrame = getPaddedFrame(
            image,
            frame * sprite.frameWidth,
            0,
            sprite.frameWidth,
            sprite.frameHeight
          )
          this.context.save()
          this.context.imageSmoothingEnabled = false
          this.context.translate(screenX, screenY)
          this.context.rotate(angle)
          this.context.drawImage(
            paddedFrame,
            -(sprite.pivotX + 1) * sprite.scale,
            -(sprite.pivotY + 1) * sprite.scale,
            paddedFrame.width * sprite.scale,
            paddedFrame.height * sprite.scale
          )
          this.context.restore()
        }
        continue
      }

      const projectileColor =
        style?.color ??
        (projectile.ownerType === 'player' ? '#facc15' : '#fb923c')
      this.drawEntity(
        projectile,
        projectileColor
      )
    }

    drawDebris(
      this.context,
      world,
      (position) => this.camera.worldToScreen(position)
    )

    drawProjectileImpacts(
      this.context,
      world,
      (position) => this.camera.worldToScreen(position),
      this.spriteLibrary
    )

    this.drawPlayer(world)
  }

  private drawDeathEffects(world: GameWorld): void {
    for (const effect of getWorldEffects(world).deaths) {
      const image = this.spriteLibrary.get(effect.spriteKey)
      const config = SPRITE_SHEETS[effect.spriteKey]
      if (!image || !config) {
        continue
      }

      const elapsed = world.elapsedTime - effect.startTime
      const progress = Math.max(0, Math.min(1, elapsed / effect.duration))
      const fadeStart = effect.duration + effect.holdTime
      const alpha =
        elapsed < fadeStart
          ? 1
          : Math.max(0, 1 - (elapsed - fadeStart) / effect.fadeTime)
      const position = this.camera.worldToScreen({ x: effect.x, y: effect.y })

      this.context.globalAlpha = alpha
      try {
        drawSprite(
          this.context,
          image,
          config,
          position,
          { id: effect.id, radius: effect.radius },
          world.elapsedTime,
          'death',
          effect.direction,
          this.canvas.width,
          this.canvas.height,
          progress
        )
      } finally {
        this.context.globalAlpha = 1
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

  private drawObstacle(obstacle: Entity): void {
    if (!obstacle.active) {
      return
    }

    if (!this.theme) {
      this.drawEntity(obstacle, '#52634b')
      return
    }

    let variantId = this.obstacleVariantIds.get(obstacle.id)
    if (!variantId) {
      variantId = pickObstacleVariant(this.theme, obstacle.position).id
      this.obstacleVariantIds.set(obstacle.id, variantId)
    }
    const sprite = OBSTACLE_SPRITES[variantId]
    const image = sprite ? this.spriteLibrary.get(sprite.assetKey) : null

    if (image && sprite) {
      const position = this.camera.worldToScreen(obstacle.position)
      drawObstacleSprite(
        this.context,
        image,
        sprite,
        position,
        obstacle,
        this.canvas.width,
        this.canvas.height
      )
      if (DEBUG_DRAW_HITBOXES) {
        this.drawHitbox(position, obstacle.radius)
      }
      return
    }

    this.drawEntity(obstacle, '#52634b')
  }

  private drawEnemy(enemy: Enemy, world: GameWorld): void {
    if (!enemy.active) {
      return
    }

    const definition = getEnemyDefinition(enemy.enemyType)
    if (!this.enemySpriteKeys.has(enemy.enemyType)) {
      this.enemySpriteKeys.set(
        enemy.enemyType,
        getEnemyDefinition(enemy.enemyType).spriteKey
      )
    }

    const spriteKey = this.enemySpriteKeys.get(enemy.enemyType)
    const image = spriteKey ? this.spriteLibrary.get(spriteKey) : null
    const config = spriteKey ? SPRITE_SHEETS[spriteKey] : undefined

    if (image && config) {
      const velocity = Math.hypot(enemy.velocity.x, enemy.velocity.y)
      const attack = getEnemyAttack(enemy, world.elapsedTime)
      const playerDistance = Math.hypot(
        world.player.position.x - enemy.position.x,
        world.player.position.y - enemy.position.y
      )
      const isContactAttacker =
        !enemy.isBoss &&
        definition.behavior !== 'ranged' &&
        definition.behavior !== 'boss' &&
        playerDistance <= world.player.radius + enemy.radius + 4
      const attackAnimation =
        attack?.animation === 'special' && config.animations.special
          ? 'special'
          : 'attack'
      const animation = attack
        ? attackAnimation
        : isContactAttacker
          ? 'attack'
          : velocity > 1
            ? 'move'
            : 'idle'
      const direction = world.player.position.x - enemy.position.x >= 0 ? 'right' : 'left'
      const position = this.camera.worldToScreen(enemy.position)

      drawSprite(
        this.context,
        image,
        config,
        position,
        enemy,
        world.elapsedTime,
        animation,
        direction,
        this.canvas.width,
        this.canvas.height,
        attack?.progress
      )
      if (DEBUG_DRAW_HITBOXES) {
        this.drawHitbox(position, enemy.radius)
      }
      return
    }

    this.drawEntity(enemy, enemy.isBoss ? '#9333ea' : '#ef4444')
  }

  private drawPlayer(world: GameWorld): void {
    const player = world.player
    if (!player.active) {
      return
    }

    if (player.velocity.x > 0) {
      this.playerFacing = 'right'
    } else if (player.velocity.x < 0) {
      this.playerFacing = 'left'
    }

    const image = this.spriteLibrary.get(PLAYER_SPRITE_KEY)
    const config = SPRITE_SHEETS[PLAYER_SPRITE_KEY]

    if (image && config) {
      const velocity = Math.hypot(player.velocity.x, player.velocity.y)
      const position = this.camera.worldToScreen(player.position)
      drawSprite(
        this.context,
        image,
        config,
        position,
        player,
        world.elapsedTime,
        velocity > 1 ? 'move' : 'idle',
        this.playerFacing,
        this.canvas.width,
        this.canvas.height
      )
      if (DEBUG_DRAW_HITBOXES) {
        this.drawHitbox(position, player.radius)
      }
      return
    }

    this.drawEntity(player, '#60a5fa')
  }

  private drawHitbox(position: Vector2, radius: number): void {
    this.context.beginPath()
    this.context.arc(position.x, position.y, radius, 0, Math.PI * 2)
    this.context.strokeStyle = '#facc15'
    this.context.lineWidth = 1
    this.context.stroke()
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