import type { Player } from '../entities/Player'
import type { LevelConfig } from '../levels/LevelConfig'
import type { GameWorld } from './GameWorld'
import type { EntityIdGenerator } from './EntityIdGenerator'

/**
 * Создаёт начальное состояние игрового мира.
 */
export class GameWorldFactory {
  constructor(
    private readonly idGenerator: EntityIdGenerator
  ) {}

  create(level: LevelConfig): GameWorld {
    const player = this.createPlayer(level)

    return {
      player,

      enemies: [],
      projectiles: [],
      pickups: [],
      obstacles: [],

      width: level.width,
      height: level.height,

      elapsedTime: 0,
      status: 'idle',

      score: 0,
      kills: 0
    }
  }

  /**
   * Создаёт персонажа с начальными характеристиками.
   */
  private createPlayer(level: LevelConfig): Player {
    return {
      id: this.idGenerator.generate(),
      type: 'player',

      position: { ...level.playerSpawn },
      velocity: { x: 0, y: 0 },

      radius: 16,
      active: true,

      health: 100,
      maxHealth: 100,

      stats: {
        moveSpeed: 220,
        damageMultiplier: 1,
        attackSpeedMultiplier: 1,
        defense: 0,
        pickupRadius: 60
      },

      weapons: [],

      level: 1,
      experience: 0,
      experienceToNextLevel: 10
    }
  }
}