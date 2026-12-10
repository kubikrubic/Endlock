import type { GameContext } from '../core/GameContext'
import type { GameSystem } from '../core/GameSystem'
import type { Enemy } from '../entities/Enemy'
import type { Projectile } from '../entities/Projectile'
import type {
  BossAttackConfig,
  BossConfig,
  ChargeAttackConfig,
  FanAttackConfig,
  SummonAttackConfig
} from '../levels/BossAttackConfig'
import type { ChargeLane, GroundZone, SummonRune } from '../effects/worldEffects'
import { getBossPhase, setBossPhase } from '../effects/bossPhase'
import { getProjectileStyle, setProjectileStyle } from '../effects/projectileStyle'
import {
  addChargeLane,
  addDebris,
  addGroundZone,
  addProjectileImpact,
  addSummonRune,
  addShockwave,
  cancelChargeLane,
  cancelGroundZone,
  pruneExpiredEffects
} from '../effects/worldEffects'
import { getEnemyDefinition } from '../levels/enemyDefinitions'
import { PROJECTILE_SPRITES } from '../rendering/projectileSprites'
import { createEnemy } from './createEnemy'
import { markEnemyAttack } from './enemyAttackState'

type BossActionState = 'idle' | 'attack' | 'transition' | 'stunned'
type AttackStage =
  | 'slam'
  | 'boulder'
  | 'fan'
  | 'summon'
  | 'charge-telegraph'
  | 'charge-dash'
  | 'charge-rest'
  | 'charge-stun'

interface AttackRuntime {
  config: BossAttackConfig
  stage: AttackStage
  startTime: number
  endTime: number
  impactTime: number
  released: boolean
  hitPlayer: boolean
  zone: GroundZone | null
  lane: ChargeLane | null
  directionX: number
  directionY: number
  previousX: number
  previousY: number
  travelled: number
  blockedFrames: number
  nextVolleyTime: number
  volleysCreated: number
  runes: SummonRune[]
  spawnedRunes: Set<SummonRune>
}

interface BossState {
  phase: 1 | 2
  state: BossActionState
  attack: AttackRuntime | null
  nextAttackTime: number
  cooldownUntil: Map<string, number>
  lastAttackId: string | null
  baseMoveSpeed: number
  transitionEndTime: number
  transitionMiddleTime: number
  transitionDebrisTriggered: boolean
  summonedEnemies: Set<Enemy>
  trackedProjectiles: Set<Projectile>
}

const CHARGE_REST_DURATION = 0.5
const CHARGE_BLOCKED_FRAME_LIMIT = 3
const CHARGE_BLOCKED_MOVEMENT_RATIO = 0.3
const BOULDER_DEBRIS_COUNT = 6
const CHARGE_HIT_DEBRIS_COUNT = 8
const CHARGE_STUN_DEBRIS_COUNT = 12
const CHARGE_DEBRIS_SPEED_MIN = 100
const CHARGE_DEBRIS_SPEED_MAX = 220
const CHARGE_DEBRIS_LIFETIME = 0.5
const CHARGE_STUN_SHOCKWAVE_RADIUS = 150
const PHASE_TRANSITION_SHOCKWAVE_RADIUS = 220
const SUMMON_DEBRIS_COUNT = 5
const SUMMON_DEBRIS_SPEED_MIN = 80
const SUMMON_DEBRIS_SPEED_MAX = 160
const SUMMON_DEBRIS_LIFETIME = 0.4
const SUMMON_SHOCKWAVE_RADIUS = 55
const SUMMON_SHOCKWAVE_DURATION = 0.2
const BOULDER_IMPACT_DEBRIS_COUNT = 14

/** Планирует атаки боссов и управляет их фазами. */
export class BossBehaviorSystem implements GameSystem {
  private readonly bossStates = new WeakMap<Enemy, BossState>()
  private readonly trackedBosses = new Set<Enemy>()

  constructor(private readonly random: () => number = Math.random) {}

  update(context: GameContext, deltaTime: number): void {
    const world = context.world
    if (world.status !== 'running' || !world.player.active) {
      return
    }

    for (const boss of this.trackedBosses) {
      const state = this.bossStates.get(boss)
      if (state) {
        this.processProjectileImpacts(context, boss, state)
      }
    }

    const worldEnemies = new Set(world.enemies)
    for (const trackedBoss of this.trackedBosses) {
      if (trackedBoss.active && worldEnemies.has(trackedBoss)) {
        continue
      }

      const state = this.bossStates.get(trackedBoss)
      if (state) {
        this.cancelCurrentAttack(state.attack)
        state.attack = null
      }
      this.trackedBosses.delete(trackedBoss)
    }

    for (const boss of world.enemies) {
      if (!boss.active) {
        continue
      }

      const config = getEnemyDefinition(boss.enemyType).boss
      if (!config) {
        continue
      }

      this.trackedBosses.add(boss)
      const state = this.getState(boss, world.elapsedTime)
      this.pruneSummonedEnemies(world, state)
      this.updatePhase(context, boss, config, state)

      if (state.state === 'transition') {
        this.updateTransition(context, boss, config, state)
      } else if (state.state === 'stunned') {
        this.updateStun(context, boss, config, state)
      } else if (state.state === 'attack' && state.attack) {
        this.updateAttack(context, boss, config, state, deltaTime)
      } else {
        this.updateIdle(context, boss, config, state)
      }
    }

    pruneExpiredEffects(world, world.elapsedTime)
  }

  private getState(boss: Enemy, now: number): BossState {
    let state = this.bossStates.get(boss)
    if (!state) {
      state = {
        phase: getBossPhase(boss),
        state: 'idle',
        attack: null,
        nextAttackTime: now,
        cooldownUntil: new Map<string, number>(),
        lastAttackId: null,
        baseMoveSpeed: boss.moveSpeed,
        transitionEndTime: 0,
        transitionMiddleTime: 0,
        transitionDebrisTriggered: false,
        summonedEnemies: new Set<Enemy>(),
        trackedProjectiles: new Set<Projectile>()
      }
      this.bossStates.set(boss, state)
    }
    return state
  }

  private updatePhase(
    context: GameContext,
    boss: Enemy,
    config: BossConfig,
    state: BossState
  ): void {
    if (
      state.phase !== 1 ||
      state.state === 'transition' ||
      boss.health > boss.maxHealth * config.phase2.healthThreshold
    ) {
      return
    }

    this.cancelCurrentAttack(state.attack)
    state.attack = null
    state.state = 'transition'
    state.transitionEndTime = context.world.elapsedTime + config.phase2.transitionDuration
    state.transitionMiddleTime = context.world.elapsedTime + config.phase2.transitionDuration / 2
    state.transitionDebrisTriggered = false
    boss.velocity.x = 0
    boss.velocity.y = 0

    markEnemyAttack(boss, context.world.elapsedTime, config.phase2.transitionDuration, 'special')
    addShockwave(
      context.world,
      boss.position.x,
      boss.position.y,
      PHASE_TRANSITION_SHOCKWAVE_RADIUS,
      context.world.elapsedTime,
      0.45,
      config.phase2.auraColor
    )
    this.spawnDebris(
      context,
      config,
      config.phase2.transitionDebrisCount,
      boss.position.x,
      boss.position.y,
      120,
      260,
      0.7
    )
  }

  private updateTransition(
    context: GameContext,
    boss: Enemy,
    config: BossConfig,
    state: BossState
  ): void {
    const now = context.world.elapsedTime
    boss.velocity.x = 0
    boss.velocity.y = 0

    if (!state.transitionDebrisTriggered && now >= state.transitionMiddleTime) {
      state.transitionDebrisTriggered = true
      addShockwave(
        context.world,
        boss.position.x,
        boss.position.y,
        PHASE_TRANSITION_SHOCKWAVE_RADIUS,
        now,
        0.35,
        config.phase2.auraColor
      )
      this.spawnDebris(
        context,
        config,
        Math.ceil(config.phase2.transitionDebrisCount / 2),
        boss.position.x,
        boss.position.y,
        120,
        260,
        0.7
      )
    }

    if (now >= state.transitionEndTime) {
      state.phase = 2
      state.state = 'idle'
      state.nextAttackTime = now + 0.6
      boss.moveSpeed = state.baseMoveSpeed * config.phase2.speedMultiplier
      setBossPhase(boss, 2)
    }
  }

  private updateStun(
    context: GameContext,
    boss: Enemy,
    config: BossConfig,
    state: BossState
  ): void {
    boss.velocity.x = 0
    boss.velocity.y = 0
    const attack = state.attack
    if (!attack || attack.stage !== 'charge-stun') {
      state.state = 'idle'
      state.attack = null
      return
    }
    if (context.world.elapsedTime >= attack.endTime) {
      this.finishAttack(boss, config, state)
    }
  }

  private updateIdle(
    context: GameContext,
    boss: Enemy,
    config: BossConfig,
    state: BossState
  ): void {
    const now = context.world.elapsedTime
    if (now < state.nextAttackTime) {
      return
    }

    const distance = Math.hypot(
      context.world.player.position.x - boss.position.x,
      context.world.player.position.y - boss.position.y
    )
    const candidates = config.attacks.filter(
      (attack) =>
        attack.minPhase <= state.phase &&
        (state.cooldownUntil.get(attack.id) ?? 0) <= now &&
        distance >= attack.minRange &&
        distance <= attack.maxRange
    )
    if (candidates.length === 0) {
      return
    }

    const alternatives =
      state.lastAttackId === null
        ? candidates
        : candidates.filter((attack) => attack.id !== state.lastAttackId)
    const selected = this.chooseAttack(alternatives.length > 0 ? alternatives : candidates)
    this.startAttack(context, boss, config, state, selected)
  }

  private chooseAttack(candidates: BossAttackConfig[]): BossAttackConfig {
    const totalWeight = candidates.reduce((sum, attack) => sum + attack.weight, 0)
    let choice = Math.max(0, Math.min(1 - Number.EPSILON, this.random())) * totalWeight
    for (const attack of candidates) {
      choice -= attack.weight
      if (choice < 0) {
        return attack
      }
    }
    return candidates[candidates.length - 1]
  }

  private startAttack(
    context: GameContext,
    boss: Enemy,
    config: BossConfig,
    state: BossState,
    attackConfig: BossAttackConfig
  ): void {
    const world = context.world
    const now = world.elapsedTime
    const phase2 = state.phase === 2
    const telegraphMultiplier = phase2 ? config.phase2.telegraphMultiplier : 1
    const directionX = world.player.position.x - boss.position.x
    const directionY = world.player.position.y - boss.position.y
    const directionLength = Math.hypot(directionX, directionY) || 1
    const runtime: AttackRuntime = {
      config: attackConfig,
      stage: 'slam',
      startTime: now,
      endTime: now,
      impactTime: 0,
      released: false,
      hitPlayer: false,
      zone: null,
      lane: null,
      directionX: directionX / directionLength,
      directionY: directionY / directionLength,
      previousX: boss.position.x,
      previousY: boss.position.y,
      travelled: 0,
      blockedFrames: 0,
      nextVolleyTime: 0,
      volleysCreated: 0,
      runes: [],
      spawnedRunes: new Set<SummonRune>()
    }

    if (attackConfig.kind === 'slam') {
      const duration = attackConfig.attackDuration * telegraphMultiplier
      runtime.stage = 'slam'
      runtime.endTime = now + duration
      runtime.impactTime = now + duration * attackConfig.impactFraction
      const radius = attackConfig.zoneRadius * (phase2 ? config.phase2.zoneRadiusMultiplier : 1)
      runtime.zone = addGroundZone(
        world,
        boss.position.x,
        boss.position.y,
        radius,
        now,
        runtime.impactTime,
        attackConfig.zoneColor
      )
      markEnemyAttack(boss, now, duration)
    } else if (attackConfig.kind === 'boulder') {
      const duration = attackConfig.attackDuration * telegraphMultiplier
      runtime.stage = 'boulder'
      runtime.endTime = now + duration
      runtime.impactTime = now + duration * attackConfig.releaseFraction
      markEnemyAttack(boss, now, duration)
    } else if (attackConfig.kind === 'fan') {
      const duration = attackConfig.attackDuration * telegraphMultiplier
      const volleys = state.phase === 2 ? attackConfig.volleysPhase2 : attackConfig.volleys
      runtime.stage = 'fan'
      runtime.impactTime = now + duration * attackConfig.releaseFraction
      runtime.nextVolleyTime = runtime.impactTime
      runtime.endTime = Math.max(
        now + duration,
        runtime.impactTime + attackConfig.volleyInterval * (volleys - 1)
      )
      markEnemyAttack(boss, now, duration)
    } else if (attackConfig.kind === 'summon') {
      const duration = attackConfig.attackDuration * telegraphMultiplier
      runtime.stage = 'summon'
      runtime.endTime = now + duration
      runtime.impactTime = now + attackConfig.runeDelay * telegraphMultiplier
      this.createSummonRunes(context, boss, state, attackConfig, runtime)
      markEnemyAttack(boss, now, duration)
    } else if (attackConfig.kind === 'charge') {
      const telegraphDuration = attackConfig.telegraphDuration * telegraphMultiplier
      runtime.stage = 'charge-telegraph'
      runtime.endTime = now + telegraphDuration
      runtime.impactTime = runtime.endTime
      runtime.lane = addChargeLane(world, {
        x: boss.position.x,
        y: boss.position.y,
        angle: Math.atan2(runtime.directionY, runtime.directionX),
        length: attackConfig.chargeDistance,
        width: attackConfig.laneWidth,
        color: attackConfig.laneColor,
        startTime: now,
        endTime: runtime.endTime,
        cancelled: false
      })
      markEnemyAttack(
        boss,
        now,
        telegraphDuration +
          attackConfig.chargeDistance / attackConfig.chargeSpeed +
          CHARGE_REST_DURATION +
          attackConfig.stunDuration
      )
    }

    state.state = 'attack'
    state.attack = runtime
    state.lastAttackId = attackConfig.id
    boss.velocity.x = 0
    boss.velocity.y = 0
  }

  private updateAttack(
    context: GameContext,
    boss: Enemy,
    config: BossConfig,
    state: BossState,
    deltaTime: number
  ): void {
    const attack = state.attack
    if (!attack) {
      state.state = 'idle'
      return
    }

    switch (attack.stage) {
      case 'slam':
        this.updateSlam(context, boss, config, state, attack)
        return
      case 'boulder':
        this.updateBoulder(context, boss, config, state, attack)
        return
      case 'fan':
        this.updateFan(context, boss, config, state, attack)
        return
      case 'summon':
        this.updateSummon(context, boss, config, state, attack)
        return
      case 'charge-telegraph':
      case 'charge-dash':
      case 'charge-rest':
      case 'charge-stun':
        this.updateCharge(context, boss, config, state, attack, deltaTime)
        return
    }
  }

  private updateSlam(
    context: GameContext,
    boss: Enemy,
    config: BossConfig,
    state: BossState,
    runtime: AttackRuntime
  ): void {
    const attack = runtime.config
    if (attack.kind !== 'slam') {
      return
    }
    const now = context.world.elapsedTime
    boss.velocity.x = 0
    boss.velocity.y = 0

    if (!runtime.released && now >= runtime.impactTime) {
      runtime.released = true
      const distance = Math.hypot(
        context.world.player.position.x - runtime.previousX,
        context.world.player.position.y - runtime.previousY
      )
      const radius =
        attack.zoneRadius * (state.phase === 2 ? config.phase2.zoneRadiusMultiplier : 1)
      if (distance <= radius + context.world.player.radius) {
        context.damage.applyDamage(context.world.player, attack.damage)
      }
      addShockwave(
        context.world,
        runtime.previousX,
        runtime.previousY,
        radius,
        now,
        0.25,
        attack.zoneColor
      )
      this.spawnDebris(
        context,
        config,
        attack.debrisCount,
        runtime.previousX,
        runtime.previousY,
        attack.debrisSpeedMin,
        attack.debrisSpeedMax,
        attack.debrisLifetime
      )
    }

    if (now >= runtime.endTime) {
      this.finishAttack(boss, config, state)
    }
  }

  private updateBoulder(
    context: GameContext,
    boss: Enemy,
    config: BossConfig,
    state: BossState,
    runtime: AttackRuntime
  ): void {
    const attack = runtime.config
    if (attack.kind !== 'boulder') {
      return
    }
    const now = context.world.elapsedTime
    boss.velocity.x = 0
    boss.velocity.y = 0

    if (!runtime.released && now >= runtime.impactTime) {
      runtime.released = true
      const dx = context.world.player.position.x - boss.position.x
      const dy = context.world.player.position.y - boss.position.y
      const length = Math.hypot(dx, dy) || 1
      const projectile = {
        id: context.createEntityId(),
        type: 'projectile' as const,
        position: {
          x: boss.position.x + (dx / length) * boss.radius * 0.6,
          y: boss.position.y + (dy / length) * boss.radius * 0.6
        },
        velocity: {
          x: (dx / length) * attack.projectileSpeed,
          y: (dy / length) * attack.projectileSpeed
        },
        radius: attack.projectileRadius,
        active: true,
        ownerId: boss.id,
        ownerType: 'enemy' as const,
        damage: attack.projectileDamage,
        lifetime: attack.projectileLifetime,
        piercing: 1
      }
      context.world.projectiles.push(projectile)
      setProjectileStyle(projectile, { color: attack.color, sprite: 'boulder' })
      state.trackedProjectiles.add(projectile)
      this.spawnDebris(
        context,
        config,
        BOULDER_DEBRIS_COUNT,
        boss.position.x,
        boss.position.y,
        100,
        180,
        0.45
      )
    }

    if (now >= runtime.endTime) {
      this.finishAttack(boss, config, state)
    }
  }

  private updateFan(
    context: GameContext,
    boss: Enemy,
    config: BossConfig,
    state: BossState,
    runtime: AttackRuntime
  ): void {
    const attack = runtime.config
    if (attack.kind !== 'fan') {
      return
    }

    const now = context.world.elapsedTime
    const volleys = state.phase === 2 ? attack.volleysPhase2 : attack.volleys
    boss.velocity.x = 0
    boss.velocity.y = 0

    while (runtime.volleysCreated < volleys && now >= runtime.nextVolleyTime) {
      this.spawnFanVolley(context, boss, attack, state.phase, state)
      runtime.volleysCreated += 1
      runtime.nextVolleyTime += attack.volleyInterval
    }

    if (now >= runtime.endTime) {
      this.finishAttack(boss, config, state)
    }
  }

  private spawnFanVolley(
    context: GameContext,
    boss: Enemy,
    attack: FanAttackConfig,
    phase: 1 | 2,
    state: BossState
  ): void {
    const player = context.world.player
    const centerAngle = Math.atan2(
      player.position.y - boss.position.y,
      player.position.x - boss.position.x
    )
    const spread = (attack.spreadDegrees * Math.PI) / 180
    const count = phase === 2 ? attack.countPhase2 : attack.count

    for (let index = 0; index < count; index += 1) {
      const progress = count === 1 ? 0.5 : index / (count - 1)
      const angle = centerAngle + (progress - 0.5) * spread
      const directionX = Math.cos(angle)
      const directionY = Math.sin(angle)
      const projectile = {
        id: context.createEntityId(),
        type: 'projectile' as const,
        position: {
          x: boss.position.x + directionX * boss.radius * 0.6,
          y: boss.position.y + directionY * boss.radius * 0.6
        },
        velocity: {
          x: directionX * attack.projectileSpeed,
          y: directionY * attack.projectileSpeed
        },
        radius: attack.projectileRadius,
        active: true,
        ownerId: boss.id,
        ownerType: 'enemy' as const,
        damage: attack.projectileDamage,
        lifetime: attack.projectileLifetime,
        piercing: 1
      }
      context.world.projectiles.push(projectile)
      setProjectileStyle(projectile, { color: attack.color, sprite: 'fire' })
      state.trackedProjectiles.add(projectile)
    }
  }

  private updateSummon(
    context: GameContext,
    boss: Enemy,
    config: BossConfig,
    state: BossState,
    runtime: AttackRuntime
  ): void {
    const attack = runtime.config
    if (attack.kind !== 'summon') {
      return
    }

    const now = context.world.elapsedTime
    boss.velocity.x = 0
    boss.velocity.y = 0

    for (const rune of runtime.runes) {
      if (rune.cancelled || runtime.spawnedRunes.has(rune) || now < rune.spawnTime) {
        continue
      }

      runtime.spawnedRunes.add(rune)
      this.pruneSummonedEnemies(context.world, state)
      if (state.summonedEnemies.size >= attack.maxAlive) {
        rune.cancelled = true
        continue
      }

      const definition = getEnemyDefinition(attack.enemyType)
      const enemy = createEnemy(context, definition, { x: rune.x, y: rune.y })
      enemy.experienceReward = 0
      context.world.enemies.push(enemy)
      state.summonedEnemies.add(enemy)
      addShockwave(
        context.world,
        rune.x,
        rune.y,
        SUMMON_SHOCKWAVE_RADIUS,
        now,
        SUMMON_SHOCKWAVE_DURATION,
        attack.color
      )
      this.spawnDebris(
        context,
        config,
        SUMMON_DEBRIS_COUNT,
        rune.x,
        rune.y,
        SUMMON_DEBRIS_SPEED_MIN,
        SUMMON_DEBRIS_SPEED_MAX,
        SUMMON_DEBRIS_LIFETIME
      )
    }

    if (now >= runtime.endTime) {
      this.finishAttack(boss, config, state)
    }
  }

  private createSummonRunes(
    context: GameContext,
    boss: Enemy,
    state: BossState,
    attack: SummonAttackConfig,
    runtime: AttackRuntime
  ): void {
    this.pruneSummonedEnemies(context.world, state)
    const requestedCount =
      state.phase === 2 ? Math.ceil(attack.count * attack.countPhase2Multiplier) : attack.count
    const availableSlots = Math.max(0, attack.maxAlive - state.summonedEnemies.size)
    const runeCount = Math.min(requestedCount, availableSlots)
    if (runeCount === 0) {
      return
    }

    const definition = getEnemyDefinition(attack.enemyType)
    const angleOffset = this.random() * Math.PI * 2
    for (let index = 0; index < runeCount; index += 1) {
      const angle = angleOffset + (index / runeCount) * Math.PI * 2
      const x = boss.position.x + Math.cos(angle) * attack.ringRadius
      const y = boss.position.y + Math.sin(angle) * attack.ringRadius
      if (
        x < definition.radius ||
        x > context.world.width - definition.radius ||
        y < definition.radius ||
        y > context.world.height - definition.radius ||
        context.world.obstacles.some(
          (obstacle) =>
            Math.hypot(x - obstacle.position.x, y - obstacle.position.y) <
            definition.radius + obstacle.radius
        )
      ) {
        continue
      }

      runtime.runes.push(
        addSummonRune(context.world, {
          x,
          y,
          startTime: context.world.elapsedTime,
          spawnTime: runtime.impactTime,
          color: attack.color,
          cancelled: false
        })
      )
    }
  }

  private pruneSummonedEnemies(world: GameContext['world'], state: BossState): void {
    for (const enemy of state.summonedEnemies) {
      if (!enemy.active || !world.enemies.includes(enemy)) {
        state.summonedEnemies.delete(enemy)
      }
    }
  }

  private processProjectileImpacts(context: GameContext, boss: Enemy, state: BossState): void {
    const config = getEnemyDefinition(boss.enemyType).boss
    for (const projectile of state.trackedProjectiles) {
      if (projectile.active) {
        continue
      }

      state.trackedProjectiles.delete(projectile)
      const style = getProjectileStyle(projectile)
      if (style?.sprite === 'fire') {
        const sprite = PROJECTILE_SPRITES.fire
        if (sprite.impact) {
          addProjectileImpact(context.world, {
            x: projectile.position.x,
            y: projectile.position.y,
            angle: Math.atan2(projectile.velocity.y, projectile.velocity.x),
            spriteKey: 'fire',
            startTime: context.world.elapsedTime,
            duration: sprite.impact.frames.length / sprite.impact.fps
          })
        }
      } else if (style?.sprite === 'boulder' && config) {
        this.spawnDebris(
          context,
          config,
          BOULDER_IMPACT_DEBRIS_COUNT,
          projectile.position.x,
          projectile.position.y,
          90,
          180,
          0.45
        )
      }
    }
  }

  private updateCharge(
    context: GameContext,
    boss: Enemy,
    config: BossConfig,
    state: BossState,
    runtime: AttackRuntime,
    deltaTime: number
  ): void {
    const attack = runtime.config
    if (attack.kind !== 'charge') {
      return
    }
    const now = context.world.elapsedTime

    if (runtime.stage === 'charge-telegraph') {
      boss.velocity.x = 0
      boss.velocity.y = 0
      if (now >= runtime.impactTime) {
        if (runtime.lane) {
          cancelChargeLane(runtime.lane)
        }
        runtime.stage = 'charge-dash'
        runtime.previousX = boss.position.x
        runtime.previousY = boss.position.y
        boss.velocity.x = runtime.directionX * attack.chargeSpeed
        boss.velocity.y = runtime.directionY * attack.chargeSpeed
        return
      } else {
        return
      }
    }

    if (runtime.stage === 'charge-dash') {
      const movedX = boss.position.x - runtime.previousX
      const movedY = boss.position.y - runtime.previousY
      const projectedMovement = Math.max(
        0,
        movedX * runtime.directionX + movedY * runtime.directionY
      )
      runtime.travelled += projectedMovement
      const expectedMovement = attack.chargeSpeed * deltaTime
      runtime.blockedFrames =
        expectedMovement > 0 && projectedMovement < expectedMovement * CHARGE_BLOCKED_MOVEMENT_RATIO
          ? runtime.blockedFrames + 1
          : 0

      const playerDistance = Math.hypot(
        context.world.player.position.x - boss.position.x,
        context.world.player.position.y - boss.position.y
      )
      if (!runtime.hitPlayer && playerDistance <= boss.radius + context.world.player.radius) {
        runtime.hitPlayer = true
        context.damage.applyDamage(context.world.player, attack.damage)
        this.spawnDebris(
          context,
          config,
          CHARGE_HIT_DEBRIS_COUNT,
          boss.position.x,
          boss.position.y,
          CHARGE_DEBRIS_SPEED_MIN,
          CHARGE_DEBRIS_SPEED_MAX,
          CHARGE_DEBRIS_LIFETIME
        )
      }

      if (
        this.wouldCrossWorldBoundary(context, boss, runtime, attack.chargeSpeed, deltaTime) ||
        runtime.blockedFrames >= CHARGE_BLOCKED_FRAME_LIMIT
      ) {
        this.stunAfterCharge(context, boss, config, state, runtime, attack)
        return
      }

      if (runtime.travelled >= attack.chargeDistance) {
        runtime.stage = 'charge-rest'
        runtime.endTime = now + CHARGE_REST_DURATION
        boss.velocity.x = 0
        boss.velocity.y = 0
        return
      }

      runtime.previousX = boss.position.x
      runtime.previousY = boss.position.y
      boss.velocity.x = runtime.directionX * attack.chargeSpeed
      boss.velocity.y = runtime.directionY * attack.chargeSpeed
      return
    }

    if (runtime.stage === 'charge-rest') {
      boss.velocity.x = 0
      boss.velocity.y = 0
      if (now >= runtime.endTime) {
        this.finishAttack(boss, config, state)
      }
      return
    }

    if (runtime.stage === 'charge-stun') {
      boss.velocity.x = 0
      boss.velocity.y = 0
      if (now >= runtime.endTime) {
        this.finishAttack(boss, config, state)
      }
    }
  }

  private wouldCrossWorldBoundary(
    context: GameContext,
    boss: Enemy,
    runtime: AttackRuntime,
    speed: number,
    deltaTime: number
  ): boolean {
    const nextX = boss.position.x + runtime.directionX * speed * deltaTime
    const nextY = boss.position.y + runtime.directionY * speed * deltaTime
    return (
      nextX < boss.radius ||
      nextX > context.world.width - boss.radius ||
      nextY < boss.radius ||
      nextY > context.world.height - boss.radius
    )
  }

  private stunAfterCharge(
    context: GameContext,
    boss: Enemy,
    config: BossConfig,
    state: BossState,
    runtime: AttackRuntime,
    attack: ChargeAttackConfig
  ): void {
    const now = context.world.elapsedTime
    runtime.stage = 'charge-stun'
    runtime.endTime = now + attack.stunDuration
    state.state = 'stunned'
    boss.velocity.x = 0
    boss.velocity.y = 0
    if (runtime.lane) {
      cancelChargeLane(runtime.lane)
    }
    addShockwave(
      context.world,
      runtime.previousX,
      runtime.previousY,
      CHARGE_STUN_SHOCKWAVE_RADIUS,
      now,
      0.3,
      config.phase2.auraColor
    )
    this.spawnDebris(
      context,
      config,
      CHARGE_STUN_DEBRIS_COUNT,
      boss.position.x,
      boss.position.y,
      CHARGE_DEBRIS_SPEED_MIN,
      CHARGE_DEBRIS_SPEED_MAX,
      CHARGE_DEBRIS_LIFETIME
    )
  }

  private finishAttack(boss: Enemy, config: BossConfig, state: BossState): void {
    const runtime = state.attack
    if (!runtime) {
      state.state = 'idle'
      return
    }

    const attackEndTime = runtime.endTime
    state.cooldownUntil.set(runtime.config.id, attackEndTime + runtime.config.cooldown)
    state.nextAttackTime =
      attackEndTime +
      config.attackInterval * (state.phase === 2 ? config.phase2.intervalMultiplier : 1)
    state.attack = null
    state.state = 'idle'
    boss.velocity.x = 0
    boss.velocity.y = 0
  }

  private cancelCurrentAttack(runtime: AttackRuntime | null): void {
    if (runtime?.zone) {
      cancelGroundZone(runtime.zone)
    }
    if (runtime?.lane) {
      cancelChargeLane(runtime.lane)
    }
    for (const rune of runtime?.runes ?? []) {
      rune.cancelled = true
    }
  }

  private spawnDebris(
    context: GameContext,
    config: BossConfig,
    count: number,
    x: number,
    y: number,
    speedMin: number,
    speedMax: number,
    lifetime: number
  ): void {
    for (let index = 0; index < count; index += 1) {
      const angle = this.random() * Math.PI * 2
      const speed = speedMin + this.random() * (speedMax - speedMin)
      const colorIndex = Math.floor(this.random() * config.debrisColors.length)
      addDebris(context.world, {
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 3 + Math.floor(this.random() * 4),
        arcHeight: 10 + this.random() * 16,
        color: config.debrisColors[colorIndex] ?? config.debrisColors[0],
        startTime: context.world.elapsedTime,
        lifetime
      })
    }
  }
}
