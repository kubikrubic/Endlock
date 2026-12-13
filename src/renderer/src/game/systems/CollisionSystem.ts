import type { GameSystem } from '../core/GameSystem'
import type { GameContext } from '../core/GameContext'
import type { Entity } from '../entities/Entity'
import type { Projectile } from '../entities/Projectile'

// Высота масштабированного спрайта игрового персонажа.
const PLAYER_SPRITE_HEIGHT = 64

/**
 * Обрабатывает столкновения игровых сущностей.
 */
export class CollisionSystem implements GameSystem {
  private contactCooldown = 0
  private readonly contactInterval = 0.5

  private readonly projectileHits = new WeakMap<Projectile, Set<number>>()

  update(context: GameContext, deltaTime: number): void {
    this.contactCooldown = Math.max(
      0,
      this.contactCooldown - deltaTime
    )

    this.resolveObstacleCollisions(context)
    this.resolveContactDamage(context)

    if (!context.world.player.active || context.world.status !== 'running') {
      return
    }

    this.resolveProjectileCollisions(context)

    // Прекращаем обработку столкновений после гибели игрока.
    if (!context.world.player.active || context.world.status !== 'running') {
      return
    }

    this.resolvePickups(context, deltaTime)
  }

  /**
   * Проверяет пересечение двух окружностей.
   */
  private intersects(a: Entity, b: Entity): boolean {
    const dx = a.position.x - b.position.x
    const dy = a.position.y - b.position.y
    const radius = a.radius + b.radius

    return dx * dx + dy * dy <= radius * radius
  }

  /**
   * Выталкивает подвижную сущность из препятствия.
   */
  private separate(entity: Entity, obstacle: Entity): void {
    const dx = entity.position.x - obstacle.position.x
    const dy = entity.position.y - obstacle.position.y

    const distance = Math.hypot(dx, dy)
    const minDistance = entity.radius + obstacle.radius

    if (distance >= minDistance) {
      return
    }

    if (distance === 0) {
      entity.position.x += minDistance
      return
    }

    const overlap = minDistance - distance

    entity.position.x += (dx / distance) * overlap
    entity.position.y += (dy / distance) * overlap
  }

  /**
   * Обрабатывает столкновения с препятствиями.
   */
  private resolveObstacleCollisions(context: GameContext): void {
    const { player, enemies, obstacles } = context.world

    for (const obstacle of obstacles) {
      if (!obstacle.active) {
        continue
      }

      if (player.active) {
        this.separate(player, obstacle)
      }

      for (const enemy of enemies) {
        if (enemy.active) {
          this.separate(enemy, obstacle)
        }
      }
    }

    // После выталкивания возвращаем игрока в границы карты.
    const minPlayerY = Math.max(
      player.radius,
      PLAYER_SPRITE_HEIGHT - player.radius
    )

    player.position.x = Math.max(
      player.radius,
      Math.min(context.world.width - player.radius, player.position.x)
    )

    player.position.y = Math.max(
      minPlayerY,
      Math.min(context.world.height - player.radius, player.position.y)
    )
  }

  /**
   * Наносит игроку контактный урон.
   */
  private resolveContactDamage(context: GameContext): void {
    const { player, enemies } = context.world

    if (!player.active || this.contactCooldown > 0) {
      return
    }

    for (const enemy of enemies) {
      if (enemy.active && this.intersects(player, enemy)) {
        this.contactCooldown = this.contactInterval

        context.damage.applyDamage(player, enemy.contactDamage)

        return
      }
    }
  }

  /**
   * Обрабатывает попадания снарядов.
   */
  private resolveProjectileCollisions(context: GameContext): void {
    const { player, enemies, projectiles } = context.world

    for (const projectile of projectiles) {
      if (!projectile.active) {
        continue
      }

      const targets = projectile.ownerType === 'player' ? enemies : [player]

      let hits = this.projectileHits.get(projectile)

      if (!hits) {
        hits = new Set<number>()
        this.projectileHits.set(projectile, hits)
      }

      for (const target of targets) {
        if (
          !target.active ||
          target.id === projectile.ownerId ||
          hits.has(target.id) ||
          !this.intersects(projectile, target)
        ) {
          continue
        }

        hits.add(target.id)

        projectile.piercing -= 1

        if (projectile.piercing <= 0) {
          projectile.active = false
        }

        context.damage.applyDamage(target, projectile.damage)

        if (!context.world.player.active || context.world.status !== 'running') {
          return
        }

        if (!projectile.active) {
          break
        }
      }
    }
  }

  /**
   * Притягивает и подбирает сферы опыта и другие предметы.
   */
  private resolvePickups(context: GameContext, deltaTime: number): void {
    const { player, pickups } = context.world
    const magnetRadius = player.stats.pickupRadius
    const collectRadius = player.radius + 6
    const pullSpeed = Math.max(player.stats.moveSpeed * 1.6, 320)

    for (const pickup of pickups) {
      if (!pickup.active) {
        continue
      }

      const dx = player.position.x - pickup.position.x
      const dy = player.position.y - pickup.position.y
      const distance = Math.hypot(dx, dy)

      if (distance <= magnetRadius + pickup.radius && distance > 0) {
        const step = Math.min(distance, pullSpeed * deltaTime)
        pickup.position.x += (dx / distance) * step
        pickup.position.y += (dy / distance) * step
      }

      const updatedDistance = Math.hypot(
        player.position.x - pickup.position.x,
        player.position.y - pickup.position.y
      )

      if (updatedDistance <= collectRadius + pickup.radius) {
        pickup.active = false

        if (pickup.pickupType === 'experience') {
          context.events.emit({
            type: 'experience-gained',
            amount: pickup.value
          })
        } else if (pickup.pickupType === 'health') {
          player.health = Math.min(player.maxHealth, player.health + pickup.value)
          context.events.emit({
            type: 'health-picked-up',
            amount: pickup.value
          })
        }
      }
    }
  }
}
