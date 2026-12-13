import type { GameWorld } from '../core/GameWorld'
import type { Entity } from '../entities/Entity'
import type { Enemy } from '../entities/Enemy'
import type { Pickup } from '../entities/Pickup'
import type { Projectile } from '../entities/Projectile'
import type { Vector2 } from '../types/Vector2'
import type { Viewport } from '../types/Viewport'
import { Camera } from './Camera'
import { getEnemyDefinition } from '../levels/enemyDefinitions'
import { GAME_SPRITE_URLS } from '../../assets/game/manifest'
import { SpriteLibrary } from './SpriteLibrary'
import { drawSprite } from './drawSprite'
import { PLAYER_SPRITE_KEY, SPRITE_SHEETS } from './spriteSheets'
import { getEnemyAttack } from '../systems/enemyAttackState'
import { isEnemyFlashing } from '../systems/EnemyHitReactionSystem'
//import { getProjectileStyle } from '../effects/projectileStyle'
//import { drawBossAura, drawDebris, drawGroundEffects, drawProjectileImpacts } from './drawEffects'
import { getWorldEffects } from '../effects/worldEffects'
import type { LevelTheme } from '../levels/obstacleVariants'
import { pickObstacleVariant } from '../levels/obstacleVariants'
import { OBSTACLE_SPRITES, drawObstacleSprite } from './obstacleSprites'
//import { PROJECTILE_SPRITES } from './projectileSprites'ы
//Закоментил конфликтные части(для изменения позже)

const DEBUG_DRAW_HITBOXES = false

interface TileRect {
  sx: number
  sy: number
  sw: number
  sh: number
}

// Ряд LOOT 16x16 на dungeon.png:
// sx = 16 * 2..7 меняет камень/кристалл в ряду
const LOOT_BLUE_GEM_RECT: TileRect = {
  sx: 16 * 7,
  sy: 16 * 22,
  sw: 16,
  sh: 16
}

const LOOT_RED_GEM_RECT: TileRect = {
  sx: 16 * 3,
  sy: 16 * 22,
  sw: 16,
  sh: 16
}
// Ряд WEAPONS 16x16
const WEAPON_ARROW_RECT: TileRect = {
  sx: 16 * 23,
  sy: 16 * 24,
  sw: 16,
  sh: 16
}

// Ряд FLOOR 16x16 для подземелья (Варианты:  sx: 16 * 34, sy: 16 * 22;  sx: 16 * 24, sy: 16 * 22,)
const DUNGEON_FLOOR_RECT: TileRect = {
  sx: 16 * 34,
  sy: 16 * 22,
  sw: 16,
  sh: 16
}

/**
 * Отвечает за отображение игрового мира.
 */
export class CanvasRenderer {
  private readonly context: CanvasRenderingContext2D
  private readonly camera = new Camera()
  private readonly spriteLibrary: SpriteLibrary
  private readonly enemySpriteKeys = new Map<string, string | null>()
  private readonly fallbackImages = new Map<string, HTMLImageElement | null>()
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

    this.camera.update(world.player.position, width, height, world.width, world.height)

    return {
      x: this.camera.position.x,
      y: this.camera.position.y,
      width,
      height
    }
  }

  private resize(): void {
    const width = Math.max(1, this.canvas.clientWidth)
    const height = Math.max(1, this.canvas.clientHeight)

    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width
      this.canvas.height = height
    }
  }
  private drawSlashEffects(world: GameWorld): void {
    const extendedWorld = world as GameWorld & {
      slashEffects?: Array<{
        x: number
        y: number
        radius: number
        angle: number
        color: string
        remaining: number
        duration: number
        spriteKey?: string
      }>
    }

    const effects = extendedWorld.slashEffects
    if (!effects || effects.length === 0) {
      return
    }

    const warriorSlashImage = this.spriteLibrary.get('slash')
    const hasWarriorSprite =
      warriorSlashImage instanceof HTMLImageElement &&
      warriorSlashImage.naturalWidth > 0 &&
      warriorSlashImage.naturalHeight > 0

    const rogueSlashImage = this.spriteLibrary.get('rogue_slash')
    const hasRogueSprite =
      rogueSlashImage instanceof HTMLImageElement &&
      rogueSlashImage.naturalWidth > 0 &&
      rogueSlashImage.naturalHeight > 0

    for (let i = effects.length - 1; i >= 0; i--) {
      const effect = effects[i]
      if (!effect) {
        continue
      }

      const safeDuration = Math.max(0.01, effect.duration)
      const clampedRemaining = Math.max(0, effect.remaining)
      const progress = 1 - Math.min(1, clampedRemaining / safeDuration)
      const alpha = Math.max(0, Math.min(1, clampedRemaining / safeDuration))
      const screenPos = this.camera.worldToScreen({ x: effect.x, y: effect.y })

      if (effect.spriteKey === 'rogue_slash' && hasRogueSprite && rogueSlashImage) {
        const cols = 6
        const rows = 5
        const frameW = rogueSlashImage.naturalWidth / cols
        const frameH = rogueSlashImage.naturalHeight / rows

        // Берём 3-й кадр (индекс 2) из 2-й строки (индекс 1)
        const sx = frameW * 3
        const sy = frameH * 1

        const scale = 0.8 + progress * 0.35
        const drawSize = effect.radius * 4 * scale
        const angleOffset = (progress - 0.5) * 0.45
        const forwardShift = (progress - 0.5) * effect.radius * 0.3

        this.context.save()
        this.context.translate(screenPos.x, screenPos.y)
        this.context.rotate(effect.angle + angleOffset)
        this.context.globalCompositeOperation = 'lighter'
        this.context.globalAlpha = alpha * 0.95

        this.context.drawImage(
          rogueSlashImage,
          sx,
          sy,
          frameW,
          frameH,
          forwardShift - drawSize / 2,
          -drawSize / 2,
          drawSize,
          drawSize
        )

        this.context.restore()
      } else if (hasWarriorSprite && warriorSlashImage) {
        const cols = 2
        const rows = 5
        const totalFrames = cols * rows
        const frameIndex = Math.min(totalFrames - 1, Math.floor(progress * totalFrames))

        const col = frameIndex % cols
        const row = Math.floor(frameIndex / cols)
        const frameW = warriorSlashImage.naturalWidth / cols
        const frameH = warriorSlashImage.naturalHeight / rows
        const drawSize = effect.radius * 3
        const WARRIOR_SLASH_ANGLE_OFFSET = -15

        this.context.save()
        this.context.translate(screenPos.x, screenPos.y)

        this.context.rotate(effect.angle + WARRIOR_SLASH_ANGLE_OFFSET)
        this.context.globalCompositeOperation = 'lighter'
        this.context.globalAlpha = Math.max(0.25, alpha)

        this.context.drawImage(
          warriorSlashImage,
          col * frameW,
          row * frameH,
          frameW,
          frameH,
          -drawSize / 2,
          -drawSize / 2,
          drawSize,
          drawSize
        )

        this.context.restore()
      } else {
        this.context.save()
        this.context.translate(screenPos.x, screenPos.y)
        this.context.rotate(effect.angle)
        this.context.globalAlpha = alpha * 0.85

        this.context.beginPath()
        this.context.arc(0, 0, effect.radius, -0.75, 0.75)
        this.context.strokeStyle = effect.color
        this.context.lineWidth = 6
        this.context.lineCap = 'round'
        this.context.stroke()

        this.context.restore()
      }

      effect.remaining -= 1 / 60
      if (effect.remaining <= 0) {
        effects.splice(i, 1)
      }
    }
  }

  render(world: GameWorld): void {
    this.resize()
    this.context.imageSmoothingEnabled = false

    const width = this.canvas.width
    const height = this.canvas.height

    this.camera.update(world.player.position, width, height, world.width, world.height)

    this.context.clearRect(0, 0, width, height)

    this.drawBackground(world)

    if (this.obstacleDrawSource !== world.obstacles) {
      this.obstacleDrawSource = world.obstacles
      this.obstacleDrawOrder = [...world.obstacles].sort(
        (first, second) => first.position.y - second.position.y
      )
    }

    //drawGroundEffects(this.context, world, (position) => this.camera.worldToScreen(position))

    for (const pickup of world.pickups) {
      this.drawPickup(pickup)
    }

    // Y-сортировка: кто ниже на экране (больше y), рисуется поверх того, кто выше
    const renderables: Array<{ y: number; draw: () => void }> = []

    for (const obstacle of this.obstacleDrawOrder ?? world.obstacles) {
      if (obstacle.active) {
        renderables.push({
          y: obstacle.position.y + obstacle.radius,
          draw: () => this.drawObstacle(obstacle)
        })
      }
    }

   // drawBossAura(this.context, world, (position) => this.camera.worldToScreen(position))

    this.drawDeathEffects(world)

    for (const enemy of world.enemies) {
      if (enemy.active) {
        renderables.push({
          y: enemy.position.y,
          draw: () => this.drawEnemy(enemy, world)
        })
      }
    }

    if (world.player.active) {
      renderables.push({
        y: world.player.position.y,
        draw: () => this.drawPlayer(world)
      })
    }

    renderables.sort((first, second) => first.y - second.y)
    for (const item of renderables) {
      item.draw()
    }

    for (const projectile of world.projectiles) {
      this.drawProjectile(projectile)
    }

    this.drawSlashEffects(world)
    //drawDebris(this.context, world, (position) => this.camera.worldToScreen(position))
  }

  private resolveImage(
    manifestKeys: readonly string[],
    fallbackUrl?: string
  ): HTMLImageElement | CanvasImageSource | null {
    for (const key of manifestKeys) {
      const fromLibrary = this.spriteLibrary.get(key)
      if (fromLibrary) {
        return fromLibrary
      }
    }

    if (!fallbackUrl) {
      return null
    }

    if (this.fallbackImages.has(fallbackUrl)) {
      return this.fallbackImages.get(fallbackUrl) ?? null
    }

    const image = new Image()
    this.fallbackImages.set(fallbackUrl, null)
    image.onload = () => {
      this.fallbackImages.set(fallbackUrl, image)
    }
    image.onerror = () => {
      this.fallbackImages.set(fallbackUrl, null)
    }
    image.src = fallbackUrl

    return null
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

    const isDungeon = this.theme === 'dungeon'
    const floorImage = isDungeon
      ? this.resolveImage(
          ['dungeon_floor', 'dungeon', 'tileset_dungeon', 'dungeon_tileset'],
          '/assets/game/environment/Dungeon_floor.png'
        )
      : this.resolveImage(
          ['grass_floor', 'floor', 'floor_grass'],
          '/assets/game/environment/floor.png'
        )

    if (floorImage) {
      const tileSize = 64

      const startX = Math.floor(cameraX / tileSize) * tileSize
      const startY = Math.floor(cameraY / tileSize) * tileSize
      const endX = Math.min(world.width, cameraX + width + tileSize)
      const endY = Math.min(world.height, cameraY + height + tileSize)

      for (let x = startX; x < endX; x += tileSize) {
        for (let y = startY; y < endY; y += tileSize) {
          if (isDungeon) {
            ctx.drawImage(
              floorImage,
              DUNGEON_FLOOR_RECT.sx,
              DUNGEON_FLOOR_RECT.sy,
              DUNGEON_FLOOR_RECT.sw,
              DUNGEON_FLOOR_RECT.sh,
              x,
              y,
              tileSize,
              tileSize
            )
          } else {
            ctx.drawImage(floorImage, x, y, tileSize, tileSize)
          }
        }
      }
    } else {
      ctx.fillStyle = isDungeon ? '#24222c' : '#203629'
      ctx.fillRect(0, 0, world.width, world.height)

      const gridSize = 64
      const startX = Math.floor(cameraX / gridSize) * gridSize
      const startY = Math.floor(cameraY / gridSize) * gridSize
      const endX = Math.min(world.width, cameraX + width)
      const endY = Math.min(world.height, cameraY + height)

      ctx.strokeStyle = isDungeon ? '#3b3747' : '#304b39'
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
    }

    ctx.strokeStyle = isDungeon ? '#7d7491' : '#8aa58e'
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

  private drawDeathEffects(world: GameWorld): void {
    const effects = getWorldEffects(world)

    for (const effect of effects.deaths) {
      const image = this.spriteLibrary.get(effect.spriteKey)
      const config = SPRITE_SHEETS[effect.spriteKey]

      if (!image || !config) {
        continue
      }

      const elapsed = world.elapsedTime - effect.startTime
      const progress = Math.max(
        0,
        Math.min(1, elapsed / effect.duration)
      )

      const fadeStart = effect.duration + effect.holdTime

      const opacity = elapsed <= fadeStart
        ? 1
        : Math.max(0, 1 - (elapsed - fadeStart) / effect.fadeTime)

      if (opacity <= 0) {
        continue
      }

      const position = this.camera.worldToScreen({
        x: effect.x,
        y: effect.y
      })

      this.context.save()
      this.context.globalAlpha = opacity

      drawSprite(
        this.context,
        image,
        config,
        position,
        effect,
        world.elapsedTime,
        'death',
        effect.direction,
        this.canvas.width,
        this.canvas.height,
        progress
      )

      this.context.restore()
    }
  }

  private drawEnemy(enemy: Enemy, world: GameWorld): void {
    if (!enemy.active) {
      return
    }

    const definition = getEnemyDefinition(enemy.enemyType)
    if (!this.enemySpriteKeys.has(enemy.enemyType)) {
      this.enemySpriteKeys.set(enemy.enemyType, getEnemyDefinition(enemy.enemyType).spriteKey)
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
        attack?.animation === 'special' && config.animations.special ? 'special' : 'attack'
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
        attack?.progress,
        isEnemyFlashing(enemy, world.elapsedTime)
      )
      if (DEBUG_DRAW_HITBOXES) {
        this.drawHitbox(position, enemy.radius)
      }
      return
    }

    this.drawEntity(enemy, enemy.isBoss ? '#9333ea' : '#ef4444')
  }

  private drawPickup(pickup: Pickup): void {
    if (!pickup.active) {
      return
    }

    const position = this.camera.worldToScreen(pickup.position)
    const radius = pickup.radius
    const size = Math.max(18, Math.round(radius * 5))
    if (
      position.x + size < 0 ||
      position.y + size < 0 ||
      position.x - size > this.canvas.width ||
      position.y - size > this.canvas.height
    ) {
      return
    }

    const isHealth = pickup.pickupType === 'health'
    const rect = isHealth ? LOOT_RED_GEM_RECT : LOOT_BLUE_GEM_RECT

    const dungeonImage = this.resolveImage(
      ['dungeon_sheet', 'dungeon', 'tileset_dungeon', 'dungeon_tileset'],
      '/assets/game/environment/dungeon.png'
    )

    if (dungeonImage) {
      this.context.drawImage(
        dungeonImage,
        rect.sx,
        rect.sy,
        rect.sw,
        rect.sh,
        Math.round(position.x - size / 2),
        Math.round(position.y - size / 2),
        size,
        size
      )
      if (DEBUG_DRAW_HITBOXES) {
        this.drawHitbox(position, radius)
      }
      return
    }

    this.drawEntity(pickup, isHealth ? '#ef4444' : '#38bdf8')
  }

  private drawProjectile(projectile: Projectile): void {
    if (!projectile.active) {
      return
    }

    const visualProjectile = projectile as Projectile & {
      kind?: 'arrow' | 'slash-wave' | 'yellow-orb' | 'laser'
      color?: string
    }
    const kind = visualProjectile.kind ?? 'arrow'

    const position = this.camera.worldToScreen(projectile.position)
    const radius = projectile.radius
    const vx = projectile.velocity?.x ?? 1
    const vy = projectile.velocity?.y ?? 0
    const angle = Math.hypot(vx, vy) > 0.0001 ? Math.atan2(vy, vx) : 0

    // 1. Лазер мага: вытянутый энергетический луч вдоль направления атаки
    if (kind === 'laser') {
      const beamLength = Math.max(68, Math.round(radius * 8))
      const beamThickness = Math.max(10, Math.round(radius * 1.6))
      const margin = Math.max(beamLength, beamThickness)

      if (
        position.x + margin < 0 ||
        position.y + margin < 0 ||
        position.x - margin > this.canvas.width ||
        position.y - margin > this.canvas.height
      ) {
        return
      }

      const outerColor = visualProjectile.color ?? '#38bdf8'

      this.context.save()
      this.context.translate(position.x, position.y)
      this.context.rotate(angle)

      // Внешнее свечение луча
      this.context.fillStyle = outerColor
      this.context.globalAlpha = 0.45
      this.context.beginPath()
      this.context.roundRect(
        -beamLength / 2,
        -beamThickness,
        beamLength,
        beamThickness * 2,
        beamThickness
      )
      this.context.fill()

      // Яркое ядро лазера
      this.context.globalAlpha = 0.95
      this.context.fillStyle = '#e0f2fe'
      this.context.beginPath()
      this.context.roundRect(
        -beamLength / 2,
        -beamThickness / 2,
        beamLength,
        beamThickness,
        beamThickness / 2
      )
      this.context.fill()

      this.context.restore()

      if (DEBUG_DRAW_HITBOXES) {
        this.drawHitbox(position, radius)
      }
      return
    }

    // 2. Ударная волна (Warrior и 3 короткие волны Rogue): дуга в направлении удара
    if (kind === 'slash-wave') {
      const arcRadius = Math.max(14, Math.round(radius * 1.15))
      const margin = arcRadius + 12

      if (
        position.x + margin < 0 ||
        position.y + margin < 0 ||
        position.x - margin > this.canvas.width ||
        position.y - margin > this.canvas.height
      ) {
        return
      }

      const waveColor = visualProjectile.color ?? '#f8fafc'

      this.context.save()
      this.context.translate(position.x, position.y)
      this.context.rotate(angle)

      this.context.beginPath()
      this.context.arc(0, 0, arcRadius, -0.85, 0.85)
      this.context.strokeStyle = waveColor
      this.context.lineWidth = Math.max(4, Math.round(radius * 0.35))
      this.context.lineCap = 'round'
      this.context.stroke()

      this.context.beginPath()
      this.context.arc(0, 0, Math.max(8, arcRadius - 5), -0.65, 0.65)
      this.context.strokeStyle = '#ffffff'
      this.context.lineWidth = Math.max(2, Math.round(radius * 0.16))
      this.context.lineCap = 'round'
      this.context.stroke()

      this.context.restore()

      if (DEBUG_DRAW_HITBOXES) {
        this.drawHitbox(position, radius)
      }
      return
    }

    // 3. Жёлтый снаряд клирика
    if (kind === 'yellow-orb') {
      const orbRadius = Math.max(7, Math.round(radius * 1.15))
      const margin = orbRadius + 8

      if (
        position.x + margin < 0 ||
        position.y + margin < 0 ||
        position.x - margin > this.canvas.width ||
        position.y - margin > this.canvas.height
      ) {
        return
      }

      const orbColor = visualProjectile.color ?? '#facc15'

      this.context.save()

      // Лёгкий ореол вокруг жёлтого шара
      this.context.beginPath()
      this.context.arc(position.x, position.y, orbRadius + 3, 0, Math.PI * 2)
      this.context.fillStyle = 'rgba(250, 204, 21, 0.3)'
      this.context.fill()

      // Основной жёлтый шар
      this.context.beginPath()
      this.context.arc(position.x, position.y, orbRadius, 0, Math.PI * 2)
      this.context.fillStyle = orbColor
      this.context.fill()

      // Светлый блик в центре
      this.context.beginPath()
      this.context.arc(
        position.x - orbRadius * 0.25,
        position.y - orbRadius * 0.25,
        Math.max(2, orbRadius * 0.35),
        0,
        Math.PI * 2
      )
      this.context.fillStyle = '#fef9c3'
      this.context.fill()

      this.context.restore()

      if (DEBUG_DRAW_HITBOXES) {
        this.drawHitbox(position, radius)
      }
      return
    }

    // 4. Стрела рейнджера
    const length = Math.max(32, Math.round(radius * 12))
    const thickness = Math.max(16, Math.round(radius * 8))
    const margin = Math.max(length, thickness)
    const Arrow_angle = 15.85
    if (
      position.x + margin < 0 ||
      position.y + margin - 30 < 0 ||
      position.x - margin > this.canvas.width ||
      position.y - margin > this.canvas.height
    ) {
      return
    }

    const dungeonImage = this.resolveImage(
      ['dungeon_sheet', 'dungeon', 'tileset_dungeon', 'dungeon_tileset'],
      '/assets/game/environment/dungeon.png'
    )

    if (dungeonImage) {
      this.context.save()
      this.context.translate(position.x, position.y)
      this.context.rotate(angle + Arrow_angle)
      this.context.drawImage(
        dungeonImage,
        WEAPON_ARROW_RECT.sx,
        WEAPON_ARROW_RECT.sy,
        WEAPON_ARROW_RECT.sw,
        WEAPON_ARROW_RECT.sh,
        -length / 2,
        -thickness / 2,
        length,
        thickness
      )
      this.context.restore()

      if (DEBUG_DRAW_HITBOXES) {
        this.drawHitbox(position, radius)
      }
      return
    }

    this.drawEntity(projectile, '#fbbf24')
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

    const playerWithClass = player as typeof player & {
      characterId?: string
      spriteKey?: string
    }
    const candidateKeys = [
      playerWithClass.spriteKey,
      playerWithClass.characterId,
      PLAYER_SPRITE_KEY
    ].filter((key): key is string => Boolean(key))

    const spriteKey =
      candidateKeys.find((key) => this.spriteLibrary.get(key) && SPRITE_SHEETS[key]) ??
      PLAYER_SPRITE_KEY

    const image = this.spriteLibrary.get(spriteKey)
    const config = SPRITE_SHEETS[spriteKey]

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

    this.context.arc(position.x, position.y, radius, 0, Math.PI * 2)

    this.context.fillStyle = color
    this.context.fill()
  }

  clear(): void {
    this.context.clearRect(0, 0, this.canvas.width, this.canvas.height)
  }
}
