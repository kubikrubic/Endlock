import type { GameContext } from '../core/GameContext'
import type { GameSystem } from '../core/GameSystem'
import type { Pickup } from '../entities/Pickup'
import type { Upgrade } from './Upgrade'
import { DEFAULT_UPGRADES } from './upgrades'

/**
 * Управляет начислением очков, сфер опыта, редким лечением и повышением уровня игрока.
 */
export class ProgressionSystem implements GameSystem {
  private unsubscribe: (() => void) | null = null

  constructor(private readonly upgradePool: readonly Upgrade[] = DEFAULT_UPGRADES) {}

  update(context: GameContext, _deltaTime: number): void {
    void _deltaTime
    if (this.unsubscribe === null) {
      this.unsubscribe = context.events.subscribe((event) => {
        if (event.type === 'enemy-killed') {
          const scoreGain = event.enemy.isBoss ? 250 : 10
          const xpValue = event.enemy.isBoss ? 100 : 25

          context.world.score += scoreGain
          this.spawnExperiencePickup(
            context,
            event.enemy.position.x,
            event.enemy.position.y,
            xpValue
          )

          if (!event.enemy.isBoss && Math.random() < 0.12) {
            this.spawnHealthPickup(
              context,
              event.enemy.position.x + 10,
              event.enemy.position.y + 6,
              15
            )
          }
        } else if (event.type === 'boss-defeated') {
          context.world.score += 250
        } else if (event.type === 'experience-gained') {
          this.applyExperience(context, event.amount)
        }
      })
    }
  }

  dispose(): void {
    this.unsubscribe?.()
    this.unsubscribe = null
  }

  private spawnExperiencePickup(context: GameContext, x: number, y: number, value: number): void {
    const pickup: Pickup = {
      id: context.createEntityId(),
      type: 'pickup',
      pickupType: 'experience',
      value,
      position: { x, y },
      radius: 8,
      active: true
    }

    context.world.pickups.push(pickup)
  }

  private spawnHealthPickup(context: GameContext, x: number, y: number, value: number): void {
    const pickup = {
      id: context.createEntityId(),
      type: 'pickup',
      pickupType: 'health',
      value,
      position: { x, y },
      radius: 8,
      active: true
    } as Pickup

    context.world.pickups.push(pickup)
  }

  private applyExperience(context: GameContext, amount: number): void {
    const player = context.world.player
    player.experience += amount

    while (player.experience >= player.experienceToNextLevel) {
      player.experience -= player.experienceToNextLevel
      player.level += 1
      player.experienceToNextLevel = Math.round(player.experienceToNextLevel * 1.35)

      const choices = this.pickUpgrades(3)
      context.events.emit({
        type: 'level-up',
        level: player.level,
        upgrades: choices
      })
    }
  }

  private pickUpgrades(count: number): Upgrade[] {
    const copy = [...this.upgradePool]
    const result: Upgrade[] = []

    while (result.length < count && copy.length > 0) {
      const idx = Math.floor(Math.random() * copy.length)
      const [picked] = copy.splice(idx, 1)
      if (picked) {
        result.push(picked)
      }
    }

    return result
  }
}
