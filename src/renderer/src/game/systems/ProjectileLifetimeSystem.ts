import type { GameSystem } from '../core/GameSystem'
import type { GameContext } from '../core/GameContext'

/**
 * Контролирует время существования снарядов.
 */
export class ProjectileLifetimeSystem implements GameSystem {
  update(context: GameContext, deltaTime: number): void {
    const { projectiles, width, height } = context.world

    for (const projectile of projectiles) {
      if (!projectile.active) {
        continue
      }

      projectile.lifetime -= deltaTime

      const { x, y } = projectile.position

      const outsideWorld =
        x < -projectile.radius ||
        y < -projectile.radius ||
        x > width + projectile.radius ||
        y > height + projectile.radius

      if (projectile.lifetime <= 0 || outsideWorld) {
        projectile.active = false
      }
    }
  }
}
