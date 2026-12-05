import type { GameContext } from '../core/GameContext'
import type { GameSystem } from '../core/GameSystem'
import type { Enemy } from '../entities/Enemy'

// TODO: баланс — минимальный дополнительный зазор между врагами.
const SEPARATION_PADDING = 2
// TODO: баланс — доля перекрытия, устраняемая за один кадр.
const SEPARATION_STRENGTH = 0.5
// TODO: баланс — максимальная коррекция позиции за один кадр.
const MAX_CORRECTION_PER_FRAME = 4
// TODO: баланс — покрывает сумму двух максимальных радиусов (56 + 56) и зазор.
const SPATIAL_GRID_CELL_SIZE = 128
const COINCIDENT_DISTANCE_EPSILON = 1e-8
const GOLDEN_ANGLE = 2.399963

/** Мягко раздвигает перекрывающихся врагов, не изменяя их скорость. */
export class EnemySeparationSystem implements GameSystem {
  private readonly activeEnemies: Enemy[] = []
  private readonly correctionX: number[] = []
  private readonly correctionY: number[] = []
  private readonly cellX: number[] = []
  private readonly cellY: number[] = []
  private readonly grid = new Map<number, Map<number, number[]>>()
  private readonly allBuckets: number[][] = []

  /** Разводит активных врагов и удерживает их внутри границ мира. */
  update(context: GameContext): void {
    const world = context.world
    if (world.status !== 'running') {
      return
    }

    for (let index = 0; index < this.allBuckets.length; index += 1) {
      this.allBuckets[index].length = 0
    }
    this.activeEnemies.length = 0

    for (const enemy of world.enemies) {
      if (!enemy.active || !Number.isFinite(enemy.radius) || enemy.radius < 0) {
        continue
      }

      if (!Number.isFinite(enemy.position.x)) {
        enemy.position.x = world.width / 2
      }
      if (!Number.isFinite(enemy.position.y)) {
        enemy.position.y = world.height / 2
      }

      this.activeEnemies.push(enemy)
    }

    const enemyCount = this.activeEnemies.length
    this.resetBuffer(this.correctionX, enemyCount)
    this.resetBuffer(this.correctionY, enemyCount)
    this.cellX.length = enemyCount
    this.cellY.length = enemyCount

    for (let index = 0; index < enemyCount; index += 1) {
      const enemy = this.activeEnemies[index]
      const x = Math.floor(enemy.position.x / SPATIAL_GRID_CELL_SIZE)
      const y = Math.floor(enemy.position.y / SPATIAL_GRID_CELL_SIZE)
      this.cellX[index] = x
      this.cellY[index] = y

      let column = this.grid.get(x)
      if (!column) {
        column = new Map<number, number[]>()
        this.grid.set(x, column)
      }

      let bucket = column.get(y)
      if (!bucket) {
        bucket = []
        column.set(y, bucket)
        this.allBuckets.push(bucket)
      }
      bucket.push(index)
    }

    for (let index = 0; index < enemyCount; index += 1) {
      const x = this.cellX[index]
      const y = this.cellY[index]

      for (let offsetX = -1; offsetX <= 1; offsetX += 1) {
        const column = this.grid.get(x + offsetX)
        if (!column) {
          continue
        }

        for (let offsetY = -1; offsetY <= 1; offsetY += 1) {
          const bucket = column.get(y + offsetY)
          if (!bucket) {
            continue
          }

          for (let bucketIndex = 0; bucketIndex < bucket.length; bucketIndex += 1) {
            const otherIndex = bucket[bucketIndex]
            if (otherIndex > index) {
              this.separatePair(index, otherIndex)
            }
          }
        }
      }
    }

    for (let index = 0; index < enemyCount; index += 1) {
      const enemy = this.activeEnemies[index]
      let pushX = this.correctionX[index]
      let pushY = this.correctionY[index]
      const correctionLength = Math.hypot(pushX, pushY)

      if (!Number.isFinite(correctionLength)) {
        pushX = 0
        pushY = 0
      } else if (correctionLength > MAX_CORRECTION_PER_FRAME) {
        const scale = MAX_CORRECTION_PER_FRAME / correctionLength
        pushX *= scale
        pushY *= scale
      }

      const x = enemy.position.x + pushX
      const y = enemy.position.y + pushY
      enemy.position.x = this.clamp(x, enemy.radius, world.width - enemy.radius)
      enemy.position.y = this.clamp(y, enemy.radius, world.height - enemy.radius)
    }
  }

  private separatePair(indexA: number, indexB: number): void {
    const enemyA = this.activeEnemies[indexA]
    const enemyB = this.activeEnemies[indexB]
    const dx = enemyA.position.x - enemyB.position.x
    const dy = enemyA.position.y - enemyB.position.y
    const minimumDistance = enemyA.radius + enemyB.radius + SEPARATION_PADDING
    const distance = Math.hypot(dx, dy)

    if (
      !Number.isFinite(distance) ||
      !Number.isFinite(minimumDistance) ||
      distance >= minimumDistance
    ) {
      return
    }

    let directionX: number
    let directionY: number
    if (distance <= COINCIDENT_DISTANCE_EPSILON) {
      const lowerId = Math.min(enemyA.id, enemyB.id)
      const sign = enemyA.id < enemyB.id ? 1 : -1
      const angle = lowerId * GOLDEN_ANGLE
      directionX = Math.cos(angle) * sign
      directionY = Math.sin(angle) * sign
    } else {
      directionX = dx / distance
      directionY = dy / distance
    }

    const overlap = (minimumDistance - distance) * SEPARATION_STRENGTH
    const massScale = Math.max(enemyA.radius, enemyB.radius)
    const massA = massScale > 0 ? (enemyA.radius / massScale) ** 2 : 0
    const massB = massScale > 0 ? (enemyB.radius / massScale) ** 2 : 0
    const totalMass = massA + massB
    const shareA = totalMass > 0 ? massB / totalMass : 0.5
    const shareB = totalMass > 0 ? massA / totalMass : 0.5

    this.correctionX[indexA] += directionX * overlap * shareA
    this.correctionY[indexA] += directionY * overlap * shareA
    this.correctionX[indexB] -= directionX * overlap * shareB
    this.correctionY[indexB] -= directionY * overlap * shareB
  }

  private resetBuffer(buffer: number[], length: number): void {
    buffer.length = length
    buffer.fill(0)
  }

  private clamp(value: number, minimum: number, maximum: number): number {
    if (!Number.isFinite(value)) {
      return minimum
    }
    return Math.max(minimum, Math.min(maximum, value))
  }
}
