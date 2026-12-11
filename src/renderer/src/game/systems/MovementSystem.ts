import type { GameSystem } from '../core/GameSystem'
import type { GameContext } from '../core/GameContext'
import type { MovableEntity } from '../entities/MovableEntity'
import type { KeyboardInput } from '../input/KeyboardInput'

/**
 * Обновляет координаты движущихся сущностей.
 */
export class MovementSystem implements GameSystem {
  constructor(private readonly input: KeyboardInput) {}

  update(context: GameContext, deltaTime: number): void {
    const { world } = context
    const { player } = world

    if (player.active) {
      const direction = this.input.getMovementDirection()

      player.velocity.x = direction.x * player.stats.moveSpeed
      player.velocity.y = direction.y * player.stats.moveSpeed

      this.move(player, deltaTime)

      // Ограничиваем перемещение границами мира.
      player.position.x = Math.max(
        player.radius,
        Math.min(world.width - player.radius, player.position.x)
      )

      player.position.y = Math.max(
        player.radius,
        Math.min(world.height - player.radius, player.position.y)
      )
    }
    // Ограничиваем перемещение границами мира.
    player.position.x = Math.max(
      player.radius,
      Math.min(world.width - player.radius, player.position.x)
    )

    player.position.y = Math.max(
      player.radius,
      Math.min(world.height - player.radius, player.position.y)
    )

    for (const obstacle of world.obstacles) {
      if (!obstacle.active) {
        continue
      }

      const dx = player.position.x - obstacle.position.x
      const dy = player.position.y - obstacle.position.y
      const minDist = player.radius + obstacle.radius
      const dist = Math.hypot(dx, dy)

      if (dist < minDist) {
        const nx = dist > 0.0001 ? dx / dist : 0
        const ny = dist > 0.0001 ? dy / dist : 1
        const overlap = minDist - dist

        player.position.x += nx * overlap
        player.position.y += ny * overlap
      }
    }
    for (const enemy of world.enemies) {
      if (enemy.active) {
        this.move(enemy, deltaTime)
      }
    }

    for (const projectile of world.projectiles) {
      if (projectile.active) {
        this.move(projectile, deltaTime)
      }
    }
  }

  private move(entity: MovableEntity, deltaTime: number): void {
    entity.position.x += entity.velocity.x * deltaTime
    entity.position.y += entity.velocity.y * deltaTime
  }
}
