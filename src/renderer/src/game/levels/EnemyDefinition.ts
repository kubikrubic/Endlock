import type { RangedAttackConfig } from './RangedAttackConfig'

/** Балансовые и визуальные данные разновидности противника. */
export interface EnemyDefinition {
  id: string
  name: string
  radius: number
  maxHealth: number
  moveSpeed: number
  contactDamage: number
  experienceReward: number
  isBoss: boolean
  behavior: 'chase' | 'ranged' | 'boss'
  spriteKey: string | null
  ranged?: RangedAttackConfig
}
