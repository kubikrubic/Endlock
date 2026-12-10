import type { GameWorld } from '../core/GameWorld'
import type { Vector2 } from '../types/Vector2'
import { getWorldEffects } from '../effects/worldEffects'
import { getBossPhase } from '../effects/bossPhase'
import { getEnemyDefinition } from '../levels/enemyDefinitions'
import type { SpriteLibrary } from './SpriteLibrary'
import { getPaddedFrame } from './drawSprite'
import { PROJECTILE_SPRITES } from './projectileSprites'

/** Рисует предупреждающие зоны и ударные кольца боссов. */
export function drawGroundEffects(
  context: CanvasRenderingContext2D,
  world: GameWorld,
  worldToScreen: (position: Vector2) => Vector2
): void {
  const time = world.elapsedTime
  const effects = getWorldEffects(world)

  context.save()
  for (const zone of effects.groundZones) {
    if (!zone.cancelled && time < zone.impactTime) {
      const progress = Math.max(
        0,
        Math.min(1, (time - zone.startTime) / (zone.impactTime - zone.startTime))
      )
      const screen = worldToScreen({ x: zone.x, y: zone.y })
      context.globalAlpha = 0.1 + progress * 0.25
      context.fillStyle = zone.color
      context.beginPath()
      context.arc(screen.x, screen.y, zone.radius, 0, Math.PI * 2)
      context.fill()
      context.globalAlpha = 0.9
      context.strokeStyle = zone.color
      context.lineWidth = 2
      context.stroke()
    }
  }

  for (const lane of effects.lanes) {
    if (lane.cancelled || time >= lane.endTime) {
      continue
    }

    const progress = Math.max(
      0,
      Math.min(1, (time - lane.startTime) / (lane.endTime - lane.startTime))
    )
    const screen = worldToScreen({ x: lane.x, y: lane.y })
    context.save()
    context.translate(screen.x, screen.y)
    context.rotate(lane.angle)
    context.globalAlpha = 0.12 + progress * 0.23
    context.fillStyle = lane.color
    context.fillRect(0, -lane.width / 2, lane.length, lane.width)
    context.globalAlpha = 0.8
    context.strokeStyle = lane.color
    context.lineWidth = 2
    context.strokeRect(0, -lane.width / 2, lane.length, lane.width)
    context.restore()
  }

  for (const rune of effects.runes) {
    if (rune.cancelled || time >= rune.spawnTime + 0.4) {
      continue
    }

    const runeDuration = rune.spawnTime - rune.startTime
    const progress =
      runeDuration <= 0 ? 1 : Math.max(0, Math.min(1, (time - rune.startTime) / runeDuration))
    const pulse = 0.75 + Math.sin(time * 8) * 0.25
    const screen = worldToScreen({ x: rune.x, y: rune.y })

    context.save()
    context.translate(screen.x, screen.y)
    context.globalAlpha = (0.25 + progress * 0.65) * pulse
    context.strokeStyle = rune.color
    context.lineWidth = 2
    context.beginPath()
    context.arc(0, 0, 30, 0, Math.PI * 2)
    context.stroke()

    context.save()
    context.rotate(time * 1.5)
    context.lineWidth = 1.5
    context.beginPath()
    context.arc(0, 0, 17, 0, Math.PI * 2)
    context.stroke()
    context.beginPath()
    context.arc(0, 0, 8, 0, Math.PI * 2)
    context.stroke()
    for (let index = 0; index < 6; index += 1) {
      const angle = (index / 6) * Math.PI * 2
      context.beginPath()
      context.moveTo(Math.cos(angle) * 21, Math.sin(angle) * 21)
      context.lineTo(Math.cos(angle) * 27, Math.sin(angle) * 27)
      context.stroke()
    }
    context.restore()
    context.restore()
  }

  for (const shockwave of effects.shockwaves) {
    const progress = Math.max(0, Math.min(1, (time - shockwave.startTime) / shockwave.duration))
    const screen = worldToScreen({ x: shockwave.x, y: shockwave.y })
    context.globalAlpha = 1 - progress
    context.strokeStyle = shockwave.color
    context.lineWidth = 4
    context.beginPath()
    context.arc(screen.x, screen.y, shockwave.maxRadius * progress, 0, Math.PI * 2)
    context.stroke()
  }
  context.restore()
}

/** Рисует пульсирующую ауру боссов второй фазы. */
export function drawBossAura(
  context: CanvasRenderingContext2D,
  world: GameWorld,
  worldToScreen: (position: Vector2) => Vector2
): void {
  const pulse = 0.425 + Math.sin(world.elapsedTime * 4) * 0.125

  context.save()
  for (const boss of world.enemies) {
    if (!boss.active || !boss.isBoss || getBossPhase(boss) !== 2) {
      continue
    }

    const bossConfig = getEnemyDefinition(boss.enemyType).boss
    if (!bossConfig) {
      continue
    }

    const screen = worldToScreen({
      x: boss.position.x,
      y: boss.position.y + boss.radius
    })
    const radiusX = boss.radius * 1.5
    const radiusY = boss.radius * 0.7

    context.save()
    context.translate(screen.x, screen.y)
    context.scale(radiusX, radiusY)
    const gradient = context.createRadialGradient(0, 0, 0, 0, 0, 1)
    gradient.addColorStop(0, bossConfig.phase2.auraColor)
    gradient.addColorStop(1, 'transparent')
    context.globalAlpha = pulse
    context.fillStyle = gradient
    context.beginPath()
    context.ellipse(0, 0, 1, 1, 0, 0, Math.PI * 2)
    context.fill()
    context.restore()

    context.globalAlpha = pulse * 0.65
    context.strokeStyle = bossConfig.phase2.auraColor
    context.lineWidth = 1.5
    context.beginPath()
    context.ellipse(screen.x, screen.y, radiusX, radiusY, 0, 0, Math.PI * 2)
    context.stroke()
  }
  context.restore()
}

/** Рисует разлетающиеся камушки боссов. */
export function drawDebris(
  context: CanvasRenderingContext2D,
  world: GameWorld,
  worldToScreen: (position: Vector2) => Vector2
): void {
  const time = world.elapsedTime
  const effects = getWorldEffects(world)

  context.save()
  context.imageSmoothingEnabled = false
  for (const debris of effects.debris) {
    const p = Math.max(0, Math.min(1, (time - debris.startTime) / debris.lifetime))
    if (p >= 1) {
      continue
    }

    const speed = Math.hypot(debris.vx, debris.vy)
    const directionX = speed === 0 ? 0 : debris.vx / speed
    const directionY = speed === 0 ? 0 : debris.vy / speed
    const distance = (speed * debris.lifetime * (1 - (1 - p) * (1 - p))) / 2
    const screen = worldToScreen({ x: debris.x, y: debris.y })
    const x = Math.round(screen.x + directionX * distance)
    const y = Math.round(screen.y + directionY * distance - debris.arcHeight * 4 * p * (1 - p))
    const alpha = p > 0.7 ? (1 - p) / 0.3 : 1

    context.globalAlpha = Math.max(0, alpha)
    context.fillStyle = debris.color
    context.fillRect(
      x - Math.floor(debris.size / 2),
      y - Math.floor(debris.size / 2),
      debris.size,
      debris.size
    )
  }
  context.restore()
}

/** Рисует одноразовые анимации попадания снарядов. */
export function drawProjectileImpacts(
  context: CanvasRenderingContext2D,
  world: GameWorld,
  worldToScreen: (position: Vector2) => Vector2,
  spriteLibrary: SpriteLibrary
): void {
  for (const impact of getWorldEffects(world).impacts) {
    const config = PROJECTILE_SPRITES[impact.spriteKey]
    const animation = config?.impact
    const image = config ? spriteLibrary.get(config.assetKey) : null
    if (!config || !animation || !image) {
      continue
    }

    const elapsed = world.elapsedTime - impact.startTime
    if (elapsed < 0 || elapsed >= impact.duration) {
      continue
    }

    const frameIndex = Math.min(animation.frames.length - 1, Math.floor(elapsed * animation.fps))
    const frame = animation.frames[frameIndex]
    const position = worldToScreen({ x: impact.x, y: impact.y })
    const screenX = Math.round(position.x)
    const screenY = Math.round(position.y)
    const width = (config.frameWidth + 2) * config.scale
    const height = (config.frameHeight + 2) * config.scale
    const left = -(config.pivotX + 1) * config.scale
    const top = -(config.pivotY + 1) * config.scale
    const right = left + width
    const bottom = top + height
    const cullingRadius = Math.max(
      Math.hypot(left, top),
      Math.hypot(right, top),
      Math.hypot(left, bottom),
      Math.hypot(right, bottom)
    )
    if (
      screenX + cullingRadius < 0 ||
      screenY + cullingRadius < 0 ||
      screenX - cullingRadius > context.canvas.width ||
      screenY - cullingRadius > context.canvas.height
    ) {
      continue
    }

    const paddedFrame = getPaddedFrame(
      image,
      frame * config.frameWidth,
      0,
      config.frameWidth,
      config.frameHeight
    )
    context.save()
    context.imageSmoothingEnabled = false
    context.translate(screenX, screenY)
    context.rotate(impact.angle)
    context.drawImage(
      paddedFrame,
      -(config.pivotX + 1) * config.scale,
      -(config.pivotY + 1) * config.scale,
      paddedFrame.width * config.scale,
      paddedFrame.height * config.scale
    )
    context.restore()
  }
}
