import type { GameContext } from '../core/GameContext'
import type { GameSystem } from '../core/GameSystem'
import type { Enemy } from '../entities/Enemy'
import { addDeathEffect, pruneExpiredEffects } from '../effects/worldEffects'
import { getEnemyDefinition } from '../levels/enemyDefinitions'
import { SPRITE_SHEETS } from '../rendering/spriteSheets'

// TODO: баланс — время удержания и угасания трупов в секундах.
const ENEMY_DEATH_HOLD_TIME = 0.3
const ENEMY_DEATH_FADE_TIME = 0.4
const BOSS_DEATH_HOLD_TIME = 1.5
const BOSS_DEATH_FADE_TIME = 0.8

/** Создаёт отдельные визуальные эффекты смерти до очистки врагов из мира. */
export class DeathEffectSystem implements GameSystem {
  private readonly processedEnemies = new WeakSet<Enemy>()

  update(context: GameContext): void {
    const world = context.world
    if (world.status !== 'running') {
      return
    }

    for (const enemy of world.enemies) {
      if (enemy.active || this.processedEnemies.has(enemy)) {
        continue
      }

      this.processedEnemies.add(enemy)
      const definition = getEnemyDefinition(enemy.enemyType)
      const spriteKey = definition.spriteKey
      if (!spriteKey) {
        continue
      }

      const spriteSheet = SPRITE_SHEETS[spriteKey]
      if (!spriteSheet) {
        continue
      }

      const deathAnimation = spriteSheet.animations.death
      const direction = world.player.position.x - enemy.position.x >= 0 ? 'right' : 'left'

      addDeathEffect(world, {
        id: enemy.id,
        x: enemy.position.x,
        y: enemy.position.y,
        radius: enemy.radius,
        spriteKey,
        direction,
        startTime: world.elapsedTime,
        duration: deathAnimation.frames / deathAnimation.fps,
        holdTime: enemy.isBoss ? BOSS_DEATH_HOLD_TIME : ENEMY_DEATH_HOLD_TIME,
        fadeTime: enemy.isBoss ? BOSS_DEATH_FADE_TIME : ENEMY_DEATH_FADE_TIME
      })
    }

    pruneExpiredEffects(world, world.elapsedTime)
  }
}
