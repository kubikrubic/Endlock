import type { Player } from '../entities/Player'
import type { LevelConfig } from '../levels/LevelConfig'
import type { GameWorld } from './GameWorld'
import type { EntityIdGenerator } from './EntityIdGenerator'
import { CHARACTER_STARTER_WEAPONS } from '../weapons/starterWeapons'

/**
 * Создаёт начальное состояние игрового мира.
 */
export class GameWorldFactory {
  constructor(private readonly idGenerator: EntityIdGenerator) {}

  create(level: LevelConfig, characterId = 'ranger_1'): GameWorld {
    const player = this.createPlayer(level, characterId)

    return {
      player,

      enemies: [],
      projectiles: [],
      pickups: [],
      obstacles: [],

      width: level.width,
      height: level.height,

      theme: level.theme,
      visual: level.visual,

      elapsedTime: 0,
      status: 'idle',

      score: 0,
      kills: 0
    }
  }

  /**
   * Создаёт персонажа с начальными характеристиками и стартовым оружием.
   */
  private createPlayer(level: LevelConfig, characterId: string): Player {
    const createStarterWeapon =
      CHARACTER_STARTER_WEAPONS[characterId] ?? CHARACTER_STARTER_WEAPONS.ranger_1

    const initialWeapons = createStarterWeapon ? [createStarterWeapon()] : []

    return {
      id: this.idGenerator.generate(),
      type: 'player',

      // Сохраняем выбранный класс на игроке для отрисовки нужного спрайта
      characterId,
      spriteKey: characterId,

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
        pickupRadius: 60,
        bonusAttacks: 0
      },

      weapons: initialWeapons,

      level: 1,
      experience: 0,
      experienceToNextLevel: 10
    } as Player
  }
}
