import type { LivingEntity } from '../entities/LivingEntity'
import type { Player } from '../entities/Player'
import type { Enemy } from '../entities/Enemy'
import type { DamageService } from './DamageService'
import type { EventBus } from './EventBus'

function isEnemyEntity(entity: LivingEntity): entity is Enemy {
  return 'enemyType' in entity
}

/**
 * Стандартная реализация системы нанесения урона.
 */
export class DefaultDamageService implements DamageService {
  constructor(private readonly events: EventBus) {}

  applyDamage(target: LivingEntity, amount: number): void {
    if (!target.active || target.health <= 0) {
      return
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      return
    }

    const isEnemy = isEnemyEntity(target)
    let damage = amount

    // Учитываем защиту игрового персонажа.
    if (!isEnemy) {
      const player = target as Player
      damage = Math.max(1, amount - player.stats.defense)
    }

    // Фактически нанесённый урон не превышает запас здоровья.
    const actualDamage = Math.min(target.health, damage)

    target.health -= actualDamage

    const died = target.health <= 0

    if (died) {
      target.active = false
    }

    if (!isEnemy) {
      this.events.emit({
        type: 'player-damaged',
        damage: actualDamage
      })
    } else {
      this.events.emit({
        type: 'enemy-damaged',
        enemy: target
      })
    }

    if (!died) {
      return
    }

    // Публикуем события, связанные с гибелью сущности.
    if (!isEnemy) {
      this.events.emit({
        type: 'player-died'
      })
    } else {
      this.events.emit({
        type: 'enemy-killed',
        enemy: target
      })

      if (target.isBoss) {
        this.events.emit({
          type: 'boss-defeated'
        })
      }
    }
  }
}
