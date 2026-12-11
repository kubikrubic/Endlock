import type { GameContext } from '../core/GameContext'
import type { Weapon } from './Weapon'
import type { Projectile } from '../entities/Projectile'
import type { Enemy } from '../entities/Enemy'

export type ProjectileVisualKind = 'arrow' | 'slash-wave' | 'yellow-orb' | 'laser'

export interface SlashVisualEffect {
  x: number
  y: number
  radius: number
  angle: number
  color: string
  remaining: number
  duration: number
  spriteKey?: string
}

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
  readonly kind?: ProjectileVisualKind
  readonly color?: string
}

export interface MeleeAreaWeaponConfig {
  readonly id: string
  readonly name: string
  readonly baseCooldown: number
  readonly baseDamage: number
  readonly hitRadius: number
  readonly hitInterval: number
  readonly baseHits: number
  readonly soundKey: string
  readonly color?: string
  readonly spriteKey?: string
}

function findNearestEnemyInRange(world: GameContext['world'], maxRange: number): Enemy | null {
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

  return nearest
}

function getSlashEffectsList(world: GameContext['world']): SlashVisualEffect[] {
  const extendedWorld = world as GameContext['world'] & {
    slashEffects?: SlashVisualEffect[]
  }

  if (!extendedWorld.slashEffects) {
    extendedWorld.slashEffects = []
  }

  return extendedWorld.slashEffects
}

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

    const target = findNearestEnemyInRange(world, this.config.range)
    if (!target) {
      return
    }

    this.cooldownTimer = effectiveCooldown

    const dx = target.position.x - player.position.x
    const dy = target.position.y - player.position.y
    const baseAngle = Math.atan2(dy, dx)

    const bonusAttacks = Math.max(0, player.stats.bonusAttacks ?? 0)
    const projectileCount = 1 + bonusAttacks
    const spreadStep = 0.12
    const damage = (this.config.baseDamage + (this.level - 1) * 0.5) * player.stats.damageMultiplier

    for (let i = 0; i < projectileCount; i++) {
      const offsetIndex = i - (projectileCount - 1) / 2
      const angle = baseAngle + offsetIndex * spreadStep
      const dirX = Math.cos(angle)
      const dirY = Math.sin(angle)

      const projectile = {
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
        piercing: this.config.basePiercing + Math.floor((this.level - 1) / 3),
        kind: this.config.kind ?? 'arrow',
        color: this.config.color
      } as Projectile

      world.projectiles.push(projectile)
    }

    events.emit({
      type: 'weapon-fired',
      weaponId: this.id,
      soundKey: this.config.soundKey
    } as never)
  }
}

export class MeleeAreaWeapon implements Weapon {
  readonly id: string
  readonly name: string
  level = 1

  private cooldownTimer = 0
  private hitsRemaining = 0
  private hitTimer = 0
  private readonly config: MeleeAreaWeaponConfig

  constructor(config: MeleeAreaWeaponConfig) {
    this.id = config.id
    this.name = config.name
    this.config = config
  }

  update(context: GameContext, deltaTime: number): void {
    const { world, events } = context
    const player = world.player

    if (!player.active) {
      return
    }

    const attackSpeed = Math.max(0.1, player.stats.attackSpeedMultiplier)

    if (this.hitsRemaining > 0) {
      this.hitTimer -= deltaTime
      if (this.hitTimer <= 0) {
        this.performAreaStrike(context)
        this.hitsRemaining -= 1
        this.hitTimer = this.config.hitInterval / attackSpeed
      }
      return
    }

    this.cooldownTimer -= deltaTime
    if (this.cooldownTimer > 0) {
      return
    }

    const hasNearbyEnemy = findNearestEnemyInRange(
      world,
      this.config.hitRadius + player.radius + 35
    )
    if (!hasNearbyEnemy) {
      return
    }

    const effectiveCooldown =
      (this.config.baseCooldown * Math.pow(0.92, this.level - 1)) / attackSpeed
    this.cooldownTimer = effectiveCooldown

    const bonusAttacks = Math.max(0, player.stats.bonusAttacks ?? 0)
    const totalHits = this.config.baseHits + bonusAttacks

    this.performAreaStrike(context)
    this.hitsRemaining = Math.max(0, totalHits - 1)
    this.hitTimer = this.config.hitInterval / attackSpeed

    events.emit({
      type: 'weapon-fired',
      weaponId: this.id,
      soundKey: this.config.soundKey
    } as never)
  }

  private performAreaStrike(context: GameContext): void {
    const { world, damage } = context
    const player = world.player

    const nearest = findNearestEnemyInRange(world, this.config.hitRadius + player.radius + 80)
    const dirX = nearest ? nearest.position.x - player.position.x : 1
    const dirY = nearest ? nearest.position.y - player.position.y : 0
    const len = Math.hypot(dirX, dirY) || 1
    const nx = dirX / len
    const ny = dirY / len
    const angle = Math.atan2(ny, nx)

    const centerX = player.position.x + nx * (this.config.hitRadius * 0.45)
    const centerY = player.position.y + ny * (this.config.hitRadius * 0.45)
    const strikeRadius = this.config.hitRadius

    const hitDamage =
      (this.config.baseDamage + (this.level - 1) * 0.5) * player.stats.damageMultiplier

    for (const enemy of world.enemies) {
      if (!enemy.active) {
        continue
      }

      const dx = enemy.position.x - centerX
      const dy = enemy.position.y - centerY
      const maxDist = strikeRadius + enemy.radius

      if (dx * dx + dy * dy <= maxDist * maxDist) {
        damage.applyDamage(enemy, hitDamage)
      }
    }

    getSlashEffectsList(world).push({
      x: centerX,
      y: centerY,
      radius: strikeRadius,
      angle,
      color: this.config.color ?? '#f8fafc',
      remaining: 0.14,
      duration: 0.14,
      spriteKey: this.config.spriteKey
    })
  }
}

export const CHARACTER_STARTER_WEAPONS: Record<string, () => Weapon> = {
  warrior_1: () =>
    new MeleeAreaWeapon({
      id: 'warrior-cleave',
      name: 'Ударная волна клинка',
      baseCooldown: 0.8,
      baseDamage: 2.5,
      hitRadius: 72,
      hitInterval: 0.12,
      baseHits: 1,
      soundKey: 'warrior_attack',
      color: '#f8fafc',
      spriteKey: 'slash'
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
      lifetime: 10,
      radius: 4,
      soundKey: 'ranger_shot',
      kind: 'arrow'
    }),
  cleric_1: () =>
    new AutoRangedWeapon({
      id: 'cleric-bolt',
      name: 'Жёлтый разряд',
      baseCooldown: 0.8,
      baseDamage: 1.5,
      range: 320,
      projectileSpeed: 440,
      basePiercing: 1,
      lifetime: 0.95,
      radius: 9,
      soundKey: 'cleric_attack',
      kind: 'yellow-orb',
      color: '#facc15'
    }),
  rogue_1: () =>
    new MeleeAreaWeapon({
      id: 'rogue-triple-strike',
      name: 'Тройной выпад',
      baseCooldown: 0.85,
      baseDamage: 1,
      hitRadius: 56,
      hitInterval: 0.08,
      baseHits: 3,
      soundKey: 'rogue_attack',
      color: '#c084fc',
      spriteKey: 'rogue_slash'
    }),
  wizard_1: () =>
    new AutoRangedWeapon({
      id: 'wizard-laser',
      name: 'Чародейский лазер',
      baseCooldown: 0.9,
      baseDamage: 2.5,
      range: 400,
      projectileSpeed: 950,
      basePiercing: 3,
      lifetime: 0.45,
      radius: 7,
      soundKey: 'wizard_attack',
      kind: 'laser',
      color: '#38bdf8'
    })
}
