import type { Enemy } from '../entities/Enemy'

import type { Upgrade } from '../progression/Upgrade'

/**
 * События, возникающие в игровом мире.
 */
export type GameEvent =
  | {
      type: 'enemy-killed'
      enemy: Enemy
    }
  | {
      type: 'enemy-damaged'
      enemy: Enemy
    }
  | {
      type: 'player-damaged'
      damage: number
    }
  | {
      type: 'player-died'
    }
  | {
      type: 'experience-gained'
      amount: number
    }
  | {
      type: 'level-up'
      level: number
      upgrades: readonly Upgrade[]
    }
  | {
      type: 'boss-defeated'
    }
  | {
    type: 'weapon-fired'
    weaponId: string
    soundKey?: string
    }
  | {
    type: 'health-picked-up'
    amount: number
    }
