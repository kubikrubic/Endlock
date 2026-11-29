import type { LivingEntity } from '../entities/LivingEntity'
import type { Player } from '../entities/Player'
import type { Enemy } from '../entities/Enemy'
import type { DamageService } from './DamageService'
import type { EventBus } from './EventBus'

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

    let damage = amount

    // Учитываем защиту игрового персонажа.
    if (target.type === 'player') {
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

    if (target.type === 'player') {
      this.events.emit({
        type: 'player-damaged',
        damage: actualDamage
      })
    }

    if (!died) {
      return
    }

    // Публикуем события, связанные с гибелью сущности.
    if (target.type === 'player') {
      this.events.emit({
        type: 'player-died'
      })
    } else if (target.type === 'enemy') {
      const enemy = target as Enemy

      this.events.emit({
        type: 'enemy-killed',
        enemy
      })

      if (enemy.isBoss) {
        this.events.emit({
          type: 'boss-defeated'
        })
      }
    }
  }
}