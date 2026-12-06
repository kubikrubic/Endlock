import type { GameContext } from '../core/GameContext'
import type { GameSystem } from '../core/GameSystem'

/**
 * Обновляет автоматические атаки и состояние оружия игрока.
 */
export class WeaponSystem implements GameSystem {
  update(context: GameContext, deltaTime: number): void {
    const { world } = context
    const player = world.player

    if (!player.active || world.status !== 'running') {
      return
    }

    for (const weapon of player.weapons) {
      weapon.update(context, deltaTime)
    }
  }
}
