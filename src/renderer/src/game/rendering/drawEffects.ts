import type { GameWorld } from '../core/GameWorld'
import type { Vector2 } from '../types/Vector2'
import { getWorldEffects } from '../effects/worldEffects'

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
    if (time < zone.impactTime) {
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
