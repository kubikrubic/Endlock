import type { GameWorld } from './GameWorld'
import type { GameSnapshot } from '../types/GameSnapshot'
import type { LevelId } from '../types/LevelId'

/**
 * Формирует снимок состояния для пользовательского интерфейса.
 */
export function createGameSnapshot(
  world: GameWorld | null,
  levelId: LevelId | null
): GameSnapshot {
  if (world === null) {
    return {
      levelId: null,
      status: 'idle',

      health: 0,
      maxHealth: 0,

      level: 1,
      experience: 0,
      experienceToNextLevel: 0,

      elapsedTime: 0,
      score: 0,
      kills: 0
    }
  }

  return {
    levelId,
    status: world.status,

    health: world.player.health,
    maxHealth: world.player.maxHealth,

    level: world.player.level,
    experience: world.player.experience,
    experienceToNextLevel:
      world.player.experienceToNextLevel,

    elapsedTime: world.elapsedTime,
    score: world.score,
    kills: world.kills
  }
}