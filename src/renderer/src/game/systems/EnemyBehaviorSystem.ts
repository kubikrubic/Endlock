import type { GameContext } from '../core/GameContext'
import type { GameSystem } from '../core/GameSystem'
import type { Enemy } from '../entities/Enemy'
import type { Projectile } from '../entities/Projectile'
import { getEnemyDefinition } from '../levels/enemyDefinitions'
import type { RangedAttackConfig } from '../levels/RangedAttackConfig'
import { markEnemyAttack } from './enemyAttackState'

const RETREAT_EDGE_PADDING = 20
// Длительность анимации дальнего удара в секундах.
const RANGED_ATTACK_ANIMATION_DURATION = 0.6

/** Дополняет преследование дальней атакой лучников и магов. */
export class EnemyBehaviorSystem implements GameSystem {
  private readonly attackCooldowns = new WeakMap<Enemy, number>()

  constructor(private readonly random: () => number = Math.random) {}

  /** Обновляет движение и перезарядку активных противников. */
  update(context: GameContext, deltaTime: number): void {
    const { player, enemies } = context.world
    if (context.world.status !== 'running' || !player.active) {
      return
    }

    for (const enemy of enemies) {
      if (!enemy.active) {
        continue
      }

      const definition = getEnemyDefinition(enemy.enemyType)
      if (definition.behavior === 'chase') {
        continue
      }
      if (definition.behavior === 'boss') {
        // TODO: фазы босса.
        continue
      }
      if (!definition.ranged) {
        continue
      }

      this.updateRangedEnemy(context, enemy, definition.ranged, deltaTime)
    }
  }

  private updateRangedEnemy(
    context: GameContext,
    enemy: Enemy,
    ranged: RangedAttackConfig,
    deltaTime: number
  ): void {
    const playerPosition = context.world.player.position
    const dx = playerPosition.x - enemy.position.x
    const dy = playerPosition.y - enemy.position.y
    const distance = Math.hypot(dx, dy)

    this.adjustRangedMovement(context, enemy, ranged, distance, dx, dy)

    let cooldown = this.attackCooldowns.get(enemy)
    if (cooldown === undefined) {
      cooldown = this.randomInRange(0, ranged.attackInterval)
    }
    cooldown -= deltaTime

    if (cooldown <= 0 && distance <= ranged.attackRange) {
      this.fireProjectile(context, enemy, ranged, dx, dy, distance)
      cooldown = ranged.attackInterval
    }

    this.attackCooldowns.set(enemy, cooldown)
  }

  private adjustRangedMovement(
    context: GameContext,
    enemy: Enemy,
    ranged: RangedAttackConfig,
    distance: number,
    dx: number,
    dy: number
  ): void {
    const upperDistance = ranged.preferredDistance + ranged.distanceTolerance
    const lowerDistance = ranged.preferredDistance - ranged.distanceTolerance

    if (distance > upperDistance) {
      return
    }
    if (distance >= lowerDistance) {
      enemy.velocity.x = 0
      enemy.velocity.y = 0
      return
    }

    const retreatX = distance === 0 ? 1 : -dx / distance
    const retreatY = distance === 0 ? 0 : -dy / distance
    let velocityX = retreatX * enemy.moveSpeed
    let velocityY = retreatY * enemy.moveSpeed
    const edgeDistance = enemy.radius + RETREAT_EDGE_PADDING

    if (
      (velocityX < 0 && enemy.position.x < edgeDistance) ||
      (velocityX > 0 && context.world.width - enemy.position.x < edgeDistance)
    ) {
      velocityX = 0
    }
    if (
      (velocityY < 0 && enemy.position.y < edgeDistance) ||
      (velocityY > 0 && context.world.height - enemy.position.y < edgeDistance)
    ) {
      velocityY = 0
    }

    enemy.velocity.x = velocityX
    enemy.velocity.y = velocityY
  }

  private fireProjectile(
    context: GameContext,
    enemy: Enemy,
    ranged: RangedAttackConfig,
    dx: number,
    dy: number,
    distance: number
  ): void {
    const directionX = distance === 0 ? 1 : dx / distance
    const directionY = distance === 0 ? 0 : dy / distance
    const projectile: Projectile & { kind?: string; color?: string } = {
      id: context.createEntityId(),
      type: 'projectile',
      position: { ...enemy.position },
      velocity: {
        x: directionX * ranged.projectileSpeed,
        y: directionY * ranged.projectileSpeed
      },
      radius: ranged.projectileRadius,
      active: true,
      ownerId: enemy.id,
      ownerType: 'enemy',
      damage: ranged.projectileDamage,
      lifetime: ranged.projectileLifetime,
      piercing: 1,
      kind: ranged.projectileKind ?? 'arrow',
      color: ranged.projectileColor
    }
    context.world.projectiles.push(projectile)
    markEnemyAttack(enemy, context.world.elapsedTime, RANGED_ATTACK_ANIMATION_DURATION)
  }

  private randomInRange(min: number, max: number): number {
    const value = Math.max(0, Math.min(1, this.random()))
    return min + value * (max - min)
  }
}
