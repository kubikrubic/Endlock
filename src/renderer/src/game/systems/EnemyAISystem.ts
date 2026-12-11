import type { GameContext } from '../core/GameContext'
import type { GameSystem } from '../core/GameSystem'

/**
 * Управляет направлением движения противников.
 */
export class EnemyAISystem implements GameSystem {
  update(context: GameContext, _deltaTime: number): void {
    const { player, enemies } = context.world

    if (!player.active) {
      return
    }

    for (const enemy of enemies) {
      if (!enemy.active) {
        continue
      }

      const dx = player.position.x - enemy.position.x
      const dy = player.position.y - enemy.position.y

      const distance = Math.hypot(dx, dy)

      // Останавливаем противника при контакте с игроком.
      if (distance <= player.radius + enemy.radius) {
        enemy.velocity.x = 0
        enemy.velocity.y = 0
        continue
      }

      enemy.velocity.x = (dx / distance) * enemy.moveSpeed
      enemy.velocity.y = (dy / distance) * enemy.moveSpeed
    }
  }
}
