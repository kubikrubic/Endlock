import type { GameSystem } from '../core/GameSystem'
import type { GameContext } from '../core/GameContext'
import type { Entity } from '../entities/Entity'

/**
 * Удаляет неактивные сущности из игрового мира.
 */
export class CleanupSystem implements GameSystem {
  update(context: GameContext, _deltaTime: number): void {
    const world = context.world

    this.removeInactive(world.enemies)
    this.removeInactive(world.projectiles)
    this.removeInactive(world.pickups)
  }

  /**
   * Удаляет неактивные элементы без создания нового массива.
   */
  private removeInactive<T extends Entity>(
    entities: T[]
  ): void {
    let writeIndex = 0

    for (const entity of entities) {
      if (entity.active) {
        entities[writeIndex] = entity
        writeIndex += 1
      }
    }

    entities.length = writeIndex
  }
}