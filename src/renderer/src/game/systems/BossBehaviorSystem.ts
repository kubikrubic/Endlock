import type { GameContext } from '../core/GameContext'
import type { GameSystem } from '../core/GameSystem'
import type { Enemy } from '../entities/Enemy'
import type { BossAttackConfig } from '../levels/BossAttackConfig'
import { getEnemyDefinition } from '../levels/enemyDefinitions'
import {
  addDebris,
  addGroundZone,
  addShockwave,
  pruneExpiredEffects
} from '../effects/worldEffects'
import { markEnemyAttack } from './enemyAttackState'

interface BossAttackState {
  cooldownUntil: number
  attack: {
    startTime: number
    endTime: number
    impactTime: number
    impactTriggered: boolean
    centerX: number
    centerY: number
  } | null
}

/** Управляет круговыми атаками активных боссов. */
export class BossBehaviorSystem implements GameSystem {
  private readonly bossStates = new WeakMap<Enemy, BossAttackState>()

  constructor(private readonly random: () => number = Math.random) {}

  update(context: GameContext): void {
    const world = context.world
    if (world.status !== 'running' || !world.player.active) {
      pruneExpiredEffects(world, world.elapsedTime)
      return
    }

    for (const boss of world.enemies) {
      if (!boss.active) {
        continue
      }

      const definition = getEnemyDefinition(boss.enemyType)
      if (!definition.bossAttack) {
        continue
      }

      this.updateBoss(context, boss, definition.bossAttack)
    }

    pruneExpiredEffects(world, world.elapsedTime)
  }

  private updateBoss(context: GameContext, boss: Enemy, config: BossAttackConfig): void {
    const world = context.world
    const now = world.elapsedTime
    let state = this.bossStates.get(boss)
    if (!state) {
      state = { cooldownUntil: 0, attack: null }
      this.bossStates.set(boss, state)
    }

    if (state.attack) {
      boss.velocity.x = 0
      boss.velocity.y = 0

      if (!state.attack.impactTriggered && now >= state.attack.impactTime && boss.active) {
        state.attack.impactTriggered = true
        this.triggerImpact(context, boss, config, state.attack)
      }

      if (now >= state.attack.endTime) {
        state.cooldownUntil = now + config.cooldown
        state.attack = null
      }
      return
    }

    const dx = world.player.position.x - boss.position.x
    const dy = world.player.position.y - boss.position.y
    const distance = Math.hypot(dx, dy)

    if (distance <= config.triggerRange && now >= state.cooldownUntil) {
      const startTime = now
      const endTime = startTime + config.attackDuration
      const impactTime = startTime + config.attackDuration * config.impactFraction
      const centerX = boss.position.x
      const centerY = boss.position.y

      state.attack = {
        startTime,
        endTime,
        impactTime,
        impactTriggered: false,
        centerX,
        centerY
      }
      boss.velocity.x = 0
      boss.velocity.y = 0
      markEnemyAttack(boss, startTime, config.attackDuration)
      addGroundZone(
        world,
        centerX,
        centerY,
        config.zoneRadius,
        startTime,
        impactTime,
        config.zoneColor
      )
    }
  }

  private triggerImpact(
    context: GameContext,
    boss: Enemy,
    config: BossAttackConfig,
    attack: NonNullable<BossAttackState['attack']>
  ): void {
    const world = context.world
    const now = world.elapsedTime
    const player = world.player
    const dx = player.position.x - attack.centerX
    const dy = player.position.y - attack.centerY
    const distance = Math.hypot(dx, dy)

    if (boss.active && distance <= config.zoneRadius + player.radius) {
      context.damage.applyDamage(player, config.damage)
    }

    addShockwave(
      world,
      attack.centerX,
      attack.centerY,
      config.zoneRadius,
      now,
      0.25,
      config.zoneColor
    )

    for (let index = 0; index < config.debrisCount; index += 1) {
      const angle = this.random() * Math.PI * 2
      const speed =
        config.debrisSpeedMin + this.random() * (config.debrisSpeedMax - config.debrisSpeedMin)
      const colorIndex = Math.floor(this.random() * config.debrisColors.length)
      const size = 3 + this.random() * 3
      const arcHeight = 10 + this.random() * 16

      addDebris(world, {
        x: attack.centerX,
        y: attack.centerY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: Math.max(3, Math.min(6, Math.round(size))),
        arcHeight,
        color: config.debrisColors[colorIndex] ?? config.debrisColors[0],
        startTime: now,
        lifetime: config.debrisLifetime
      })
    }
  }
}
