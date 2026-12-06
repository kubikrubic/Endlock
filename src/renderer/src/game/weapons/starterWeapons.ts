import type { GameContext } from '../core/GameContext'
import type { Weapon } from './Weapon'
import type { Projectile } from '../entities/Projectile'
import type { Enemy } from '../entities/Enemy'

export interface AutoWeaponConfig {
  readonly id: string
  readonly name: string
  readonly baseCooldown: number
  readonly baseDamage: number
  readonly range: number
  readonly projectileSpeed: number
  readonly basePiercing: number
  readonly lifetime: number
  readonly radius: number
  readonly soundKey: string
}

/**
 * Автоматическое оружие, наводящееся на ближайшего активного врага в радиусе.
 */
export class AutoRangedWeapon implements Weapon {
  readonly id: string
  readonly name: string
  level = 1

  private cooldownTimer = 0
  private readonly config: AutoWeaponConfig

  constructor(config: AutoWeaponConfig) {
    this.id = config.id
    this.name = config.name
    this.config = config
  }

  update(context: GameContext, deltaTime: number): void {
    const { world, events, createEntityId } = context
    const player = world.player

    if (!player.active) {
      return
    }

    const attackSpeed = Math.max(0.1, player.stats.attackSpeedMultiplier)
    const effectiveCooldown =
      (this.config.baseCooldown * Math.pow(0.92, this.level - 1)) / attackSpeed

    this.cooldownTimer -= deltaTime
    if (this.cooldownTimer > 0) {
      return
    }

    const target = this.findNearestEnemy(world, this.config.range)
    if (!target) {
      return
    }

    this.cooldownTimer = effectiveCooldown

    const dx = target.position.x - player.position.x
    const dy = target.position.y - player.position.y
    const length = Math.hypot(dx, dy) || 1
    const dirX = dx / length
    const dirY = dy / length

    const damage =
      (this.config.baseDamage + (this.level - 1) * 0.5) * player.stats.damageMultiplier

    const projectile: Projectile = {
      id: createEntityId(),
      type: 'projectile',
      ownerId: player.id,
      ownerType: 'player',
      position: {
        x: player.position.x + dirX * (player.radius + this.config.radius),
        y: player.position.y + dirY * (player.radius + this.config.radius)
      },
      velocity: {
        x: dirX * this.config.projectileSpeed,
        y: dirY * this.config.projectileSpeed
      },
      radius: this.config.radius,
      active: true,
      damage,
      lifetime: this.config.lifetime,
      piercing: this.config.basePiercing + Math.floor((this.level - 1) / 3)
    }

    world.projectiles.push(projectile)

    events.emit({
      type: 'weapon-fired',
      weaponId: this.id,
      soundKey: this.config.soundKey
    } as never)
  }

  private findNearestEnemy(
    world: GameContext['world'],
    maxRange: number
  ): Enemy | null {
    const px = world.player.position.x
    const py = world.player.position.y
    const maxRangeSq = maxRange * maxRange

    let nearest: Enemy | null = null
    let bestDistSq = maxRangeSq

    for (const enemy of world.enemies) {
      if (!enemy.active) {
        continue
      }

      const dx = enemy.position.x - px
      const dy = enemy.position.y - py
      const distSq = dx * dx + dy * dy

      if (distSq <= bestDistSq) {
        bestDistSq = distSq
        nearest = enemy
      }
    }

    return nearest}
}
/** Пресеты стартового оружия, перенесённые из классов roguelike.py. */
export const CHARACTER_STARTER_WEAPONS: Record<string, () => Weapon> = {
  warrior_1: () =>
    new AutoRangedWeapon({
      id: 'warrior-cleave',
      name: 'Боевой клинок',
      baseCooldown: 0.75,
      baseDamage: 2,
      range: 140,
      projectileSpeed: 360,
      basePiercing: 2,
      lifetime: 0.45,
      radius: 12,
      soundKey: 'warrior_attack'
    }),
  ranger_1: () =>
    new AutoRangedWeapon({
      id: 'ranger-bow',
      name: 'Дальнобойный лук',
      baseCooldown: 0.65,
      baseDamage: 1,
      range: 420,
      projectileSpeed: 620,
      basePiercing: 1,
      lifetime: 1.2,
      radius: 6,
      soundKey: 'ranger_shot'
    }),
  cleric_1: () =>
    new AutoRangedWeapon({
      id: 'cleric-bolt',
      name: 'Светлый разряд',
      baseCooldown: 0.85,
      baseDamage: 1,
      range: 280,
      projectileSpeed: 420,
      basePiercing: 1,
      lifetime: 0.9,
      radius: 8,
      soundKey: 'cleric_attack'
    }),
  rogue_1: () =>
    new AutoRangedWeapon({
      id: 'rogue-dagger',
      name: 'Метательный кинжал',
      baseCooldown: 0.45,
      baseDamage: 1,
      range: 240,
      projectileSpeed: 560,
      basePiercing: 1,
      lifetime: 0.7,
      radius: 6,
      soundKey: 'rogue_attack'
    }),
  wizard_1: () =>
    new AutoRangedWeapon({
      id: 'wizard-orb',
      name: 'Чародейская сфера',
      baseCooldown: 0.8,
      baseDamage: 2,
      range: 360,
      projectileSpeed: 440,
      basePiercing: 2,
      lifetime: 1.1,
      radius: 10,
      soundKey: 'wizard_attack'
    })
}
