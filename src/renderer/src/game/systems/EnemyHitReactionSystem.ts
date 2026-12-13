import type { GameContext } from '../core/GameContext'
import type { GameSystem } from '../core/GameSystem'
import type { Enemy } from '../entities/Enemy'
import { getEnemyDefinition } from '../levels/enemyDefinitions'

// TODO: баланс — длительность красной вспышки в секундах.
const FLASH_DURATION = 0.12
// TODO: баланс — длительность отбрасывания в секундах.
const KNOCKBACK_DURATION = 0.18
// TODO: баланс — базовая сила отбрасывания для каждого стартового оружия.
const KNOCKBACK_BY_WEAPON: Record<string, number> = {
  'wizard-laser': 80,
  'cleric-bolt': 90,
  'ranger-bow': 180,
  'rogue-triple-strike': 160,
  'warrior-cleave': 260
}
// TODO: баланс — сила для оружий, отсутствующих в таблице.
const DEFAULT_KNOCKBACK = 150

interface KnockbackState {
  vx: number
  vy: number
  remaining: number
}

const flashUntil = new WeakMap<Enemy, number>()

/** Возвращает, должна ли сейчас отображаться вспышка урона врага. */
export function isEnemyFlashing(enemy: Enemy, time: number): boolean {
  const endTime = flashUntil.get(enemy)
  return endTime !== undefined && time < endTime
}

/** Обнаруживает урон по здоровью и применяет визуальную реакцию врагов. */
export class EnemyHitReactionSystem implements GameSystem {
  private readonly lastHealth = new WeakMap<Enemy, number>()
  private readonly knockback = new WeakMap<Enemy, KnockbackState>()

  update(context: GameContext, deltaTime: number): void {
    const world = context.world
    if (world.status !== 'running') {
      return
    }

    for (const enemy of world.enemies) {
      const state = this.knockback.get(enemy)
      if (!state) {
        continue
      }

      if (!enemy.active) {
        this.knockback.delete(enemy)
        continue
      }

      enemy.position.x += state.vx * deltaTime
      enemy.position.y += state.vy * deltaTime
      state.remaining -= deltaTime
      enemy.position.x = Math.max(
        enemy.radius,
        Math.min(world.width - enemy.radius, enemy.position.x)
      )
      enemy.position.y = Math.max(
        enemy.radius,
        Math.min(world.height - enemy.radius, enemy.position.y)
      )

      if (state.remaining <= 0) {
        this.knockback.delete(enemy)
      }
    }

    for (const enemy of world.enemies) {
      const previousHealth = this.lastHealth.get(enemy) ?? enemy.maxHealth
      if (enemy.health < previousHealth) {
        const definition = getEnemyDefinition(enemy.enemyType)
        if (definition.oneHitKill && enemy.active && enemy.health > 0) {
          context.damage.applyDamage(enemy, enemy.health)
        }

        flashUntil.set(enemy, world.elapsedTime + FLASH_DURATION)

        if (!enemy.isBoss && enemy.active) {
          let dx = enemy.position.x - world.player.position.x
          let dy = enemy.position.y - world.player.position.y
          const distance = Math.hypot(dx, dy)
          if (distance < 1e-6) {
            dx = 1
            dy = 0
          } else {
            dx /= distance
            dy /= distance
          }

          const weaponId = world.player.weapons[0]?.id
          const baseStrength = KNOCKBACK_BY_WEAPON[weaponId ?? ''] ?? DEFAULT_KNOCKBACK
          const speed = (baseStrength * Math.min(1, 20 / enemy.radius)) / KNOCKBACK_DURATION
          this.knockback.set(enemy, {
            vx: dx * speed,
            vy: dy * speed,
            remaining: KNOCKBACK_DURATION
          })
        }
      }

      this.lastHealth.set(enemy, Math.max(0, enemy.health))
    }
  }
}
