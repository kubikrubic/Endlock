import type { Upgrade } from './Upgrade'
import type { Player } from '../entities/Player'
import { AutoRangedWeapon } from '../weapons/starterWeapons'

/**
 * Набор базовых улучшений для развития персонажа.
 */
export const DEFAULT_UPGRADES: readonly Upgrade[] = [
  {
    id: 'might',
    name: 'Сила удара',
    description: 'Увеличивает множитель урона на 20%.',
    apply(player: Player): void {
      player.stats.damageMultiplier += 0.2
    }
  },
  {
    id: 'haste',
    name: 'Быстрые руки',
    description: 'Увеличивает скорость атаки на 15%.',
    apply(player: Player): void {
      player.stats.attackSpeedMultiplier += 0.15
    }
  },
  {
    id: 'swiftness',
    name: 'Лёгкий шаг',
    description: 'Увеличивает скорость передвижения на 15%.',
    apply(player: Player): void {
      player.stats.moveSpeed *= 1.15
    }
  },
  {
    id: 'magnet',
    name: 'Притяжение сфер',
    description: 'Увеличивает радиус подбора опыта и предметов на 30%.',
    apply(player: Player): void {
      player.stats.pickupRadius *= 1.3
    }
  },
  {
    id: 'armor',
    name: 'Стойкость',
    description: 'Увеличивает защиту на 1.',
    apply(player: Player): void {
      player.stats.defense += 1
    }
  },
  {
    id: 'extra-dagger',
    name: 'Дополнительный кинжал',
    description: 'Добавляет метательный кинжал или повышает его уровень.',
    apply(player: Player): void {
      const existing = player.weapons.find((w) => w.id === 'rogue-dagger')
      if (existing) {
        existing.level += 1
        return
      }

      player.weapons.push(
        new AutoRangedWeapon({
          id: 'rogue-dagger',
          name: 'Метательный кинжал',
          baseCooldown: 0.55,
          baseDamage: 1,
          range: 300,
          projectileSpeed: 540,
          basePiercing: 1,
          lifetime: 0.8,
          radius: 6,
          soundKey: 'rogue_attack'
        })
      )
    }
  }
]
